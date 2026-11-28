import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { AppShell } from './components/AppShell';
import { DashboardView } from './components/DashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginScreen } from './components/LoginScreen';
import { OrderFormModal } from './components/OrderFormModal';
import { OrdersView } from './components/OrdersView';
import { RecipeFormModal } from './components/RecipeFormModal';
import { RecipesView } from './components/RecipesView';
import { ScheduleFormModal } from './components/ScheduleFormModal';
import { ScheduleView } from './components/ScheduleView';
import { ShoppingListView } from './components/ShoppingListView';
import { auth } from './firebase';
import { useBakeryStore } from './hooks/useBakeryStore';
import { NavTab, Order, ProductionSchedule, Recipe } from './types/bakery';

function AuthenticatedApp({ user }: { user: User }) {
  const {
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
  } = useBakeryStore(user);

  const [activeTab, setActiveTab] = useState<NavTab>('ringkasan');

  // Order Modal State
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);

  // Recipe Modal & Detail State
  const [recipeModalOpen, setRecipeModalOpen] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);
  const [prefillRecipeName, setPrefillRecipeName] = useState<string | undefined>(undefined);
  const [selectedRecipeIdForDetail, setSelectedRecipeIdForDetail] = useState<string | null>(null);

  // Schedule Modal State
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [scheduleTargetOrderId, setScheduleTargetOrderId] = useState<string | null>(null);
  const [editingSchedule, setEditingSchedule] = useState<ProductionSchedule | null>(null);

  const unscheduledCount = useMemo(() => {
    const scheduledIds = new Set(schedules.map((s) => s.orderId));
    return orders.filter((o) => o.status !== 'Selesai' && !scheduledIds.has(o.id)).length;
  }, [orders, schedules]);

  const handleOpenAddOrder = useCallback(() => {
    setEditingOrder(null);
    setOrderModalOpen(true);
  }, []);

  const handleOpenEditOrder = useCallback((order: Order) => {
    setEditingOrder(order);
    setOrderModalOpen(true);
  }, []);

  const handleSaveOrder = useCallback(
    (data: Omit<Order, 'id' | 'createdAt'>, editingId?: string) => {
      if (editingId) {
        updateOrder(editingId, data);
      } else {
        addOrder(data);
      }
    },
    [addOrder, updateOrder]
  );

  const handleOpenAddRecipe = useCallback((prefillName?: string) => {
    setEditingRecipe(null);
    setPrefillRecipeName(prefillName);
    setRecipeModalOpen(true);
  }, []);

  const handleOpenEditRecipe = useCallback((recipe: Recipe) => {
    setEditingRecipe(recipe);
    setPrefillRecipeName(undefined);
    setRecipeModalOpen(true);
  }, []);

  const handleSaveRecipe = useCallback(
    (data: Omit<Recipe, 'id' | 'updatedAt'>, editingId?: string) => {
      if (editingId) {
        updateRecipe(editingId, data);
      } else {
        addRecipe(data);
      }
    },
    [addRecipe, updateRecipe]
  );

  const handleOpenScheduleModal = useCallback(
    (orderId?: string | null, schedule?: ProductionSchedule | null) => {
      setScheduleTargetOrderId(orderId ?? null);
      setEditingSchedule(schedule ?? null);
      setScheduleModalOpen(true);
    },
    []
  );

  const handleOpenRecipeDetail = useCallback((recipeId: string) => {
    setSelectedRecipeIdForDetail(recipeId);
    setActiveTab('resep');
  }, []);

  const handleCreateMissingRecipe = useCallback((cakeName: string) => {
    setActiveTab('resep');
    setEditingRecipe(null);
    setPrefillRecipeName(cakeName);
    setRecipeModalOpen(true);
  }, []);

  const handleLogout = useCallback(async () => {
    await signOut(auth);
  }, []);

  return (
    <AppShell
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onQuickAddOrder={handleOpenAddOrder}
      onResetDemo={resetDemoData}
      onLogout={handleLogout}
      userDisplayName={user.displayName || 'Pemilik Usaha'}
      userEmail={user.email || ''}
      unscheduledCount={unscheduledCount}
    >
      {dataLoading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 bg-white border border-slate-200 rounded-xl animate-pulse" />
            ))}
          </div>
          <div className="h-48 bg-white border border-slate-200 rounded-xl animate-pulse" />
        </div>
      ) : (
        <>
          {activeTab === 'ringkasan' && (
            <DashboardView
              orders={orders}
              recipes={recipes}
              schedules={schedules}
              checkedIngredients={checkedIngredients}
              onNavigate={setActiveTab}
              onScheduleOrder={(orderId) => handleOpenScheduleModal(orderId, null)}
              onOpenRecipe={handleOpenRecipeDetail}
            />
          )}

          {activeTab === 'pesanan' && (
            <OrdersView
              orders={orders}
              recipes={recipes}
              schedules={schedules}
              onAddOrder={handleOpenAddOrder}
              onEditOrder={handleOpenEditOrder}
              onDeleteOrder={deleteOrder}
              onChangeStatus={updateOrderStatus}
              onScheduleOrder={(orderId) => handleOpenScheduleModal(orderId, null)}
              onOpenRecipe={handleOpenRecipeDetail}
            />
          )}

          {activeTab === 'resep' && (
            <RecipesView
              recipes={recipes}
              initialSelectedRecipeId={selectedRecipeIdForDetail}
              onClearInitialSelected={() => setSelectedRecipeIdForDetail(null)}
              onAddRecipe={handleOpenAddRecipe}
              onEditRecipe={handleOpenEditRecipe}
              onDeleteRecipe={deleteRecipe}
            />
          )}

          {activeTab === 'jadwal' && (
            <ScheduleView
              orders={orders}
              recipes={recipes}
              schedules={schedules}
              onOpenScheduleModal={handleOpenScheduleModal}
              onDeleteSchedule={deleteSchedule}
              onUpdateOrderStatus={updateOrderStatus}
            />
          )}

          {activeTab === 'belanja' && (
            <ShoppingListView
              orders={orders}
              recipes={recipes}
              checkedIngredients={checkedIngredients}
              onToggleChecked={toggleIngredientChecked}
              onResetChecks={resetShoppingChecks}
              onCreateMissingRecipe={handleCreateMissingRecipe}
            />
          )}
        </>
      )}

      {/* Modals */}
      <OrderFormModal
        isOpen={orderModalOpen}
        editingOrder={editingOrder}
        recipes={recipes}
        onClose={() => setOrderModalOpen(false)}
        onSave={handleSaveOrder}
      />

      <RecipeFormModal
        isOpen={recipeModalOpen}
        editingRecipe={editingRecipe}
        initialCakeName={prefillRecipeName}
        onClose={() => setRecipeModalOpen(false)}
        onSave={handleSaveRecipe}
      />

      <ScheduleFormModal
        isOpen={scheduleModalOpen}
        initialOrderId={scheduleTargetOrderId}
        editingSchedule={editingSchedule}
        orders={orders}
        recipes={recipes}
        schedules={schedules}
        onClose={() => setScheduleModalOpen(false)}
        onSave={upsertSchedule}
      />
    </AppShell>
  );
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="text-sm text-slate-600 font-medium">Memeriksa sesi masuk...</div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      {user ? <AuthenticatedApp user={user} /> : <LoginScreen />}
    </ErrorBoundary>
  );
}
