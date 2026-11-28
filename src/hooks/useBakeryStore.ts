import { useCallback, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  createInitialOrders,
  createInitialSchedules,
  INITIAL_RECIPES,
} from '../data/seedData';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Order, OrderStatus, ProductionSchedule, Recipe } from '../types/bakery';

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
}

function buildOrderPayload(
  uid: string,
  input: Omit<Order, 'id' | 'createdAt'>,
  includeCreatedAt: boolean
) {
  const payload: Record<string, unknown> = {
    ownerId: uid,
    customerName: input.customerName.trim().slice(0, 120),
    source: input.source,
    cakeName: input.cakeName.trim().slice(0, 120),
    quantity: Math.min(100000, Math.max(1, Math.round(input.quantity))),
    deliveryDate: input.deliveryDate.slice(0, 10),
    deliveryTime: input.deliveryTime.slice(0, 5),
    status: input.status,
    updatedAt: serverTimestamp(),
  };

  if (input.contactOrNote && input.contactOrNote.trim()) {
    payload.contactOrNote = input.contactOrNote.trim().slice(0, 500);
  }
  if (input.recipeId && input.recipeId.trim()) {
    payload.recipeId = input.recipeId.trim().slice(0, 128);
  }
  if (includeCreatedAt) {
    payload.createdAt = serverTimestamp();
  }
  return payload;
}

function buildRecipePayload(
  uid: string,
  input: Omit<Recipe, 'id' | 'updatedAt'>,
  includeCreatedAt: boolean
) {
  const payload: Record<string, unknown> = {
    ownerId: uid,
    name: input.name.trim().slice(0, 120),
    category: input.category,
    yieldPcs: Math.min(10000, Math.max(1, Math.round(input.yieldPcs))),
    ingredients: input.ingredients.slice(0, 50).map((ing) => ({
      id: sanitizeId(ing.id || `ing-${Date.now()}`),
      name: ing.name.trim().slice(0, 100),
      amount: Number(ing.amount),
      unit: ing.unit.trim().slice(0, 30),
    })),
    steps: input.steps.slice(0, 30).map((st, idx) => ({
      id: sanitizeId(st.id || `stp-${Date.now()}-${idx}`),
      order: idx + 1,
      title: st.title.trim().slice(0, 120),
      instruction: st.instruction.trim().slice(0, 500),
      durationMinutes: Math.max(1, Math.round(Number(st.durationMinutes))),
      cannotMultitask: Boolean(st.cannotMultitask),
    })),
    updatedAt: serverTimestamp(),
  };

  if (input.notes && input.notes.trim()) {
    payload.notes = input.notes.trim().slice(0, 1000);
  }
  if (includeCreatedAt) {
    payload.createdAt = serverTimestamp();
  }
  return payload;
}

function buildSchedulePayload(
  uid: string,
  input: Omit<ProductionSchedule, 'id'>,
  includeCreatedAt: boolean
) {
  const payload: Record<string, unknown> = {
    ownerId: uid,
    orderId: sanitizeId(input.orderId),
    date: input.date.slice(0, 10),
    startTime: input.startTime.slice(0, 5),
    endTime: input.endTime.slice(0, 5),
    updatedAt: serverTimestamp(),
  };

  if (input.notes && input.notes.trim()) {
    payload.notes = input.notes.trim().slice(0, 500);
  }
  if (includeCreatedAt) {
    payload.createdAt = serverTimestamp();
  }
  return payload;
}

export function useBakeryStore(user: User | null) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [schedules, setSchedules] = useState<ProductionSchedule[]>([]);
  const [checkedIngredients, setCheckedIngredients] = useState<Record<string, boolean>>({});
  const [dataLoading, setDataLoading] = useState(false);

  const seedSampleWorkspace = useCallback(async (uid: string) => {
    const recipesPath = `users/${uid}/recipes`;
    const ordersPath = `users/${uid}/orders`;
    const schedulesPath = `users/${uid}/schedules`;

    // 1. Seed recipes and orders first so schedule create rules `exists(/orders/orderId)` pass
    const batch1 = writeBatch(db);
    for (const r of INITIAL_RECIPES) {
      const ref = doc(db, recipesPath, sanitizeId(r.id));
      batch1.set(ref, buildRecipePayload(uid, r, true));
    }
    const seedOrders = createInitialOrders();
    for (const o of seedOrders) {
      const ref = doc(db, ordersPath, sanitizeId(o.id));
      batch1.set(ref, buildOrderPayload(uid, o, true));
    }
    await batch1.commit();

    // 2. Seed schedules after orders are committed
    const batch2 = writeBatch(db);
    const seedSchedules = createInitialSchedules();
    for (const s of seedSchedules) {
      const ref = doc(db, schedulesPath, sanitizeId(s.id));
      batch2.set(ref, buildSchedulePayload(uid, s, true));
    }
    await batch2.commit();
  }, []);

  useEffect(() => {
    if (!user) {
      setOrders([]);
      setRecipes([]);
      setSchedules([]);
      setCheckedIngredients({});
      setDataLoading(false);
      return;
    }

    let cancelled = false;
    const uid = user.uid;
    setDataLoading(true);

    // Ensure private profile exists & seed initial kitchen data on very first login
    const initUserWorkspace = async () => {
      const profilePath = `users/${uid}/private/profile`;
      try {
        const profileRef = doc(db, 'users', uid, 'private', 'profile');
        const snap = await getDoc(profileRef);
        if (!snap.exists()) {
          await setDoc(profileRef, {
            ownerId: uid,
            email: (user.email || 'user@example.com').slice(0, 254),
            displayName: (user.displayName || 'Pemilik Usaha').slice(0, 120),
            ...(user.photoURL ? { photoURL: user.photoURL.slice(0, 500) } : {}),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await seedSampleWorkspace(uid);
        }
      } catch (error) {
        if (!cancelled) {
          handleFirestoreError(error, OperationType.WRITE, profilePath);
        }
      }
    };

    initUserWorkspace();

    let ordersReady = false;
    let recipesReady = false;
    let schedulesReady = false;
    const checkDone = () => {
      if (!cancelled && ordersReady && recipesReady && schedulesReady) {
        setDataLoading(false);
      }
    };

    const ordersPath = `users/${uid}/orders`;
    const ordersQuery = query(
      collection(db, 'users', uid, 'orders'),
      where('ownerId', '==', uid)
    );
    const unsubOrders = onSnapshot(
      ordersQuery,
      (snapshot) => {
        if (cancelled) return;
        const list: Order[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            customerName: String(data.customerName ?? ''),
            contactOrNote: data.contactOrNote ? String(data.contactOrNote) : undefined,
            source: data.source as Order['source'],
            recipeId: data.recipeId ? String(data.recipeId) : undefined,
            cakeName: String(data.cakeName ?? ''),
            quantity: Number(data.quantity ?? 1),
            deliveryDate: String(data.deliveryDate ?? ''),
            deliveryTime: String(data.deliveryTime ?? ''),
            status: data.status as OrderStatus,
            createdAt: '',
          };
        });
        setOrders(list);
        ordersReady = true;
        checkDone();
      },
      (error) => {
        if (!cancelled) handleFirestoreError(error, OperationType.LIST, ordersPath);
      }
    );

    const recipesPath = `users/${uid}/recipes`;
    const recipesQuery = query(
      collection(db, 'users', uid, 'recipes'),
      where('ownerId', '==', uid)
    );
    const unsubRecipes = onSnapshot(
      recipesQuery,
      (snapshot) => {
        if (cancelled) return;
        const list: Recipe[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: String(data.name ?? ''),
            category: data.category as Recipe['category'],
            yieldPcs: Number(data.yieldPcs ?? 20),
            ingredients: Array.isArray(data.ingredients) ? data.ingredients : [],
            steps: Array.isArray(data.steps) ? data.steps : [],
            notes: data.notes ? String(data.notes) : undefined,
            updatedAt: '',
          };
        });
        setRecipes(list);
        recipesReady = true;
        checkDone();
      },
      (error) => {
        if (!cancelled) handleFirestoreError(error, OperationType.LIST, recipesPath);
      }
    );

    const schedulesPath = `users/${uid}/schedules`;
    const schedulesQuery = query(
      collection(db, 'users', uid, 'schedules'),
      where('ownerId', '==', uid)
    );
    const unsubSchedules = onSnapshot(
      schedulesQuery,
      (snapshot) => {
        if (cancelled) return;
        const list: ProductionSchedule[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            orderId: String(data.orderId ?? ''),
            date: String(data.date ?? ''),
            startTime: String(data.startTime ?? ''),
            endTime: String(data.endTime ?? ''),
            notes: data.notes ? String(data.notes) : undefined,
          };
        });
        setSchedules(list);
        schedulesReady = true;
        checkDone();
      },
      (error) => {
        if (!cancelled) handleFirestoreError(error, OperationType.LIST, schedulesPath);
      }
    );

    const shoppingPath = `users/${uid}/shopping/default`;
    const unsubShopping = onSnapshot(
      doc(db, 'users', uid, 'shopping', 'default'),
      (snapshot) => {
        if (cancelled) return;
        if (snapshot.exists()) {
          const keys = snapshot.data().checkedKeys;
          if (Array.isArray(keys)) {
            const nextMap: Record<string, boolean> = {};
            for (const k of keys) {
              if (typeof k === 'string') nextMap[k] = true;
            }
            setCheckedIngredients(nextMap);
          }
        } else {
          setCheckedIngredients({});
        }
      },
      (error) => {
        if (!cancelled) handleFirestoreError(error, OperationType.GET, shoppingPath);
      }
    );

    return () => {
      cancelled = true;
      unsubOrders();
      unsubRecipes();
      unsubSchedules();
      unsubShopping();
    };
  }, [user, seedSampleWorkspace]);

  const addOrder = useCallback(
    async (input: Omit<Order, 'id' | 'createdAt'>) => {
      if (!user) return;
      const orderId = sanitizeId(`ord-${Date.now()}`);
      const path = `users/${user.uid}/orders/${orderId}`;
      try {
        await setDoc(doc(db, 'users', user.uid, 'orders', orderId), buildOrderPayload(user.uid, input, true));
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [user]
  );

  const updateOrder = useCallback(
    async (id: string, updates: Omit<Order, 'id' | 'createdAt'>) => {
      if (!user) return;
      const path = `users/${user.uid}/orders/${id}`;
      try {
        const updateData: Record<string, unknown> = {
          customerName: updates.customerName.trim().slice(0, 120),
          source: updates.source,
          cakeName: updates.cakeName.trim().slice(0, 120),
          quantity: Math.min(100000, Math.max(1, Math.round(updates.quantity))),
          deliveryDate: updates.deliveryDate.slice(0, 10),
          deliveryTime: updates.deliveryTime.slice(0, 5),
          status: updates.status,
          updatedAt: serverTimestamp(),
          contactOrNote: (updates.contactOrNote ?? '').trim().slice(0, 500),
          recipeId: (updates.recipeId ?? '').trim().slice(0, 128),
        };
        await updateDoc(doc(db, 'users', user.uid, 'orders', id), updateData);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [user]
  );

  const updateOrderStatus = useCallback(
    async (id: string, status: OrderStatus) => {
      if (!user) return;
      const path = `users/${user.uid}/orders/${id}`;
      try {
        await updateDoc(doc(db, 'users', user.uid, 'orders', id), {
          status,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [user]
  );

  const deleteOrder = useCallback(
    async (id: string) => {
      if (!user) return;
      const path = `users/${user.uid}/orders/${id}`;
      try {
        const linkedSchedules = schedules.filter((s) => s.orderId === id);
        for (const s of linkedSchedules) {
          await deleteDoc(doc(db, 'users', user.uid, 'schedules', s.id));
        }
        await deleteDoc(doc(db, 'users', user.uid, 'orders', id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [user, schedules]
  );

  const addRecipe = useCallback(
    async (input: Omit<Recipe, 'id' | 'updatedAt'>) => {
      if (!user) return;
      const recipeId = sanitizeId(`resep-${Date.now()}`);
      const path = `users/${user.uid}/recipes/${recipeId}`;
      try {
        await setDoc(
          doc(db, 'users', user.uid, 'recipes', recipeId),
          buildRecipePayload(user.uid, input, true)
        );
        // Auto-link unlinked active orders matching cake name
        const matchingOrders = orders.filter(
          (o) =>
            !o.recipeId &&
            o.status !== 'Selesai' &&
            o.cakeName.trim().toLowerCase() === input.name.trim().toLowerCase()
        );
        for (const ord of matchingOrders) {
          await updateDoc(doc(db, 'users', user.uid, 'orders', ord.id), {
            recipeId,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [user, orders]
  );

  const updateRecipe = useCallback(
    async (id: string, updates: Omit<Recipe, 'id' | 'updatedAt'>) => {
      if (!user) return;
      const path = `users/${user.uid}/recipes/${id}`;
      try {
        await updateDoc(doc(db, 'users', user.uid, 'recipes', id), {
          name: updates.name.trim().slice(0, 120),
          category: updates.category,
          yieldPcs: Math.min(10000, Math.max(1, Math.round(updates.yieldPcs))),
          ingredients: updates.ingredients.slice(0, 50),
          steps: updates.steps.slice(0, 30),
          notes: (updates.notes ?? '').trim().slice(0, 1000),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [user]
  );

  const deleteRecipe = useCallback(
    async (id: string) => {
      if (!user) return;
      const path = `users/${user.uid}/recipes/${id}`;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'recipes', id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [user]
  );

  const upsertSchedule = useCallback(
    async (input: Omit<ProductionSchedule, 'id'> & { id?: string }) => {
      if (!user) return;
      const existing = schedules.find(
        (s) => s.id === input.id || s.orderId === input.orderId
      );
      const schId = existing ? existing.id : sanitizeId(`sch-${Date.now()}`);
      const path = `users/${user.uid}/schedules/${schId}`;

      try {
        if (existing) {
          await updateDoc(doc(db, 'users', user.uid, 'schedules', schId), {
            date: input.date.slice(0, 10),
            startTime: input.startTime.slice(0, 5),
            endTime: input.endTime.slice(0, 5),
            notes: (input.notes ?? '').trim().slice(0, 500),
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(
            doc(db, 'users', user.uid, 'schedules', schId),
            buildSchedulePayload(user.uid, input, true)
          );
        }

        const linkedOrder = orders.find((o) => o.id === input.orderId);
        if (linkedOrder && linkedOrder.status === 'Menunggu') {
          await updateDoc(doc(db, 'users', user.uid, 'orders', linkedOrder.id), {
            status: 'Diproses',
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [user, schedules, orders]
  );

  const deleteSchedule = useCallback(
    async (id: string) => {
      if (!user) return;
      const path = `users/${user.uid}/schedules/${id}`;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'schedules', id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [user]
  );

  const toggleIngredientChecked = useCallback(
    async (key: string) => {
      if (!user) return;
      const path = `users/${user.uid}/shopping/default`;
      const nextMap = { ...checkedIngredients, [key]: !checkedIngredients[key] };
      const checkedKeys = Object.entries(nextMap)
        .filter(([, val]) => Boolean(val))
        .map(([k]) => k)
        .slice(0, 200);

      try {
        await setDoc(doc(db, 'users', user.uid, 'shopping', 'default'), {
          ownerId: user.uid,
          checkedKeys,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [user, checkedIngredients]
  );

  const resetShoppingChecks = useCallback(async () => {
    if (!user) return;
    const path = `users/${user.uid}/shopping/default`;
    try {
      await setDoc(doc(db, 'users', user.uid, 'shopping', 'default'), {
        ownerId: user.uid,
        checkedKeys: [],
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }, [user]);

  const resetDemoData = useCallback(async () => {
    if (!user) return;
    const uid = user.uid;
    try {
      const [schSnap, ordSnap, recSnap] = await Promise.all([
        getDocs(query(collection(db, 'users', uid, 'schedules'), where('ownerId', '==', uid))),
        getDocs(query(collection(db, 'users', uid, 'orders'), where('ownerId', '==', uid))),
        getDocs(query(collection(db, 'users', uid, 'recipes'), where('ownerId', '==', uid))),
      ]);

      const delBatch = writeBatch(db);
      schSnap.docs.forEach((d) => delBatch.delete(d.ref));
      ordSnap.docs.forEach((d) => delBatch.delete(d.ref));
      recSnap.docs.forEach((d) => delBatch.delete(d.ref));
      await delBatch.commit();

      await seedSampleWorkspace(uid);
      await setDoc(doc(db, 'users', uid, 'shopping', 'default'), {
        ownerId: uid,
        checkedKeys: [],
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
    }
  }, [user, seedSampleWorkspace]);

  return {
    orders,
    recipes,
    schedules,
    checkedIngredients,
    dataLoading,
    addOrder,
    updateOrder,
    updateOrderStatus,
    deleteOrder,
    addRecipe,
    updateRecipe,
    deleteRecipe,
    upsertSchedule,
    deleteSchedule,
    toggleIngredientChecked,
    resetShoppingChecks,
    resetDemoData,
  };
}
