import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { StoreConfig } from '../types';
import { WooCommerceService } from '../services/api';

interface StoreContextType {
  stores: StoreConfig[];
  activeStore: StoreConfig | null;
  api: WooCommerceService | null;
  isLoadingStores: boolean;
  addStore: (store: Omit<StoreConfig, 'id' | 'createdAt'>) => Promise<boolean>;
  removeStore: (id: string) => Promise<void>;
  selectStore: (id: string) => Promise<void>;
  updateStore: (store: StoreConfig) => Promise<void>;
}

interface StoreMetadata {
  id: string;
  name: string;
  url: string;
  currencySymbol?: string;
  createdAt: number;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

const STORAGE_KEY_STORES = '@woo_admin_stores';
const STORAGE_KEY_ACTIVE = '@woo_admin_active_store_id';
const SECURE_SECRET_PREFIX = 'woo_store_secret_';

async function saveStoreSecret(id: string, consumerKey: string, consumerSecret: string): Promise<void> {
  const payload = JSON.stringify({ consumerKey, consumerSecret });
  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(SECURE_SECRET_PREFIX + id, payload);
  } else {
    await SecureStore.setItemAsync(SECURE_SECRET_PREFIX + id, payload);
  }
}

async function readStoreSecret(id: string): Promise<{ consumerKey: string; consumerSecret: string } | null> {
  try {
    const raw =
      Platform.OS === 'web'
        ? await AsyncStorage.getItem(SECURE_SECRET_PREFIX + id)
        : await SecureStore.getItemAsync(SECURE_SECRET_PREFIX + id);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error('Error reading secure store secret:', e);
  }
  return null;
}

async function deleteStoreSecret(id: string): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      await AsyncStorage.removeItem(SECURE_SECRET_PREFIX + id);
    } else {
      await SecureStore.deleteItemAsync(SECURE_SECRET_PREFIX + id);
    }
  } catch {
    // ignore cleanup errors
  }
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [stores, setStores] = useState<StoreConfig[]>([]);
  const [activeStore, setActiveStore] = useState<StoreConfig | null>(null);
  const [isLoadingStores, setIsLoadingStores] = useState(true);

  useEffect(() => {
    loadStores();
  }, []);

  const persistMetadataList = async (list: StoreConfig[]) => {
    const metadata: StoreMetadata[] = list.map((s) => ({
      id: s.id,
      name: s.name,
      url: s.url,
      currencySymbol: s.currencySymbol,
      createdAt: s.createdAt,
    }));
    await AsyncStorage.setItem(STORAGE_KEY_STORES, JSON.stringify(metadata));
  };

  const loadStores = async () => {
    try {
      setIsLoadingStores(true);
      const savedStores = await AsyncStorage.getItem(STORAGE_KEY_STORES);
      const activeId = await AsyncStorage.getItem(STORAGE_KEY_ACTIVE);

      if (savedStores) {
        const parsed: any[] = JSON.parse(savedStores);
        const hydrated: StoreConfig[] = [];
        let needsMigration = false;

        for (const item of parsed) {
          // پشتیبانی و انتقال خودکار داده‌های قدیمی از AsyncStorage به SecureStore
          if (item.consumerKey && item.consumerSecret) {
            await saveStoreSecret(item.id, item.consumerKey, item.consumerSecret);
            needsMigration = true;
            hydrated.push(item as StoreConfig);
          } else {
            const secret = await readStoreSecret(item.id);
            if (secret) {
              hydrated.push({
                ...item,
                consumerKey: secret.consumerKey,
                consumerSecret: secret.consumerSecret,
              });
            }
          }
        }

        if (needsMigration) {
          await persistMetadataList(hydrated);
        }

        setStores(hydrated);
        if (hydrated.length > 0) {
          const current = hydrated.find((s) => s.id === activeId) || hydrated[0];
          setActiveStore(current);
        }
      }
    } catch (e) {
      console.error('Failed to load stores:', e);
    } finally {
      setIsLoadingStores(false);
    }
  };

  const addStore = async (storeData: Omit<StoreConfig, 'id' | 'createdAt'>): Promise<boolean> => {
    try {
      const newStore: StoreConfig = {
        ...storeData,
        id: Date.now().toString(),
        createdAt: Date.now(),
      };

      await saveStoreSecret(newStore.id, newStore.consumerKey, newStore.consumerSecret);

      const updatedStores = [...stores, newStore];
      setStores(updatedStores);
      await persistMetadataList(updatedStores);

      setActiveStore(newStore);
      await AsyncStorage.setItem(STORAGE_KEY_ACTIVE, newStore.id);

      return true;
    } catch (e) {
      console.error('Failed to add store:', e);
      return false;
    }
  };

  const removeStore = async (id: string) => {
    const updated = stores.filter((s) => s.id !== id);
    setStores(updated);
    await persistMetadataList(updated);
    await deleteStoreSecret(id);

    if (activeStore?.id === id) {
      const nextActive = updated.length > 0 ? updated[0] : null;
      setActiveStore(nextActive);
      if (nextActive) {
        await AsyncStorage.setItem(STORAGE_KEY_ACTIVE, nextActive.id);
      } else {
        await AsyncStorage.removeItem(STORAGE_KEY_ACTIVE);
      }
    }
  };

  const selectStore = async (id: string) => {
    const target = stores.find((s) => s.id === id);
    if (target) {
      setActiveStore(target);
      await AsyncStorage.setItem(STORAGE_KEY_ACTIVE, id);
    }
  };

  const updateStore = async (store: StoreConfig) => {
    await saveStoreSecret(store.id, store.consumerKey, store.consumerSecret);
    const updated = stores.map((s) => (s.id === store.id ? store : s));
    setStores(updated);
    await persistMetadataList(updated);
    if (activeStore?.id === store.id) {
      setActiveStore(store);
    }
  };

  const api = useMemo(() => {
    return activeStore ? new WooCommerceService(activeStore) : null;
  }, [activeStore]);

  return (
    <StoreContext.Provider
      value={{
        stores,
        activeStore,
        api,
        isLoadingStores,
        addStore,
        removeStore,
        selectStore,
        updateStore,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
};
