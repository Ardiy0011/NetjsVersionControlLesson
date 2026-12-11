import { useNotifications } from "@/config/hooks/notification.hooks";
import { Weapon } from "@/types/weapon";
import { WeaponMovement } from "@/types/weapon-movement";
import { useState, useEffect, useCallback } from "react";
import { dummyApi } from "./dummyApi.service";
import { SUB as SUB_PROXY } from "@/services/service";

// Define type for database weapon (matching the db schema)
interface DbWeapon {
  id: string;
  serialNumber: string;
  type: string;
  model: string;
  manufacturer: string;
  status: string;
  location: string;
  lastInspection: string;
  createdBy: string;
  createdDate: string;
}

// Use dummy API in development or when no API host is configured
const useDummyData = process.env.NODE_ENV === 'development';
const controller = SUB_PROXY;

/**
 * Custom hook to get all weapons
 */
export const useGetWeapons = () => {
  const [data, setData] = useState<Weapon[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const notifications = useNotifications();
  
  useEffect(() => {
    const fetchData = async () => {
      try {
        if (useDummyData) {
          // Use dummy API for development
          const result = await dummyApi.getWeapons();
          setData(result as Weapon[]);
        } else {
          // Use real API for production
          const response = await fetch(`${controller}api/weapons`);
          if (!response.ok) throw new Error('Failed to fetch weapons');
          const result = await response.json();
          setData(result);
        }
      } catch (err) {
        setError(err instanceof Error ? err : new Error('Unknown error'));
        notifications.error('Error loading weapons');
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchData();
  }, []); // Remove notifications from dependencies to prevent infinite loop
  
  return { data, isLoading, error };
};

/**
 * Custom hook to search weapons
 */
export const useSearchWeapons = () => {
  const [data, setData] = useState<Weapon[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const notifications = useNotifications();
  
  // Function to search weapons with optional query
  const search = useCallback(async (query?: string) => {
    setIsLoading(true);
    try {
      if (useDummyData) {
        // Use dummy API for development
        const result = await dummyApi.getWeapons();
        // Filter by query if provided
        const filteredResult = query 
          ? result.filter((w: DbWeapon) => 
              w.serialNumber.includes(query) || 
              w.model.includes(query) || 
              w.type.includes(query))
          : result;
        setData(filteredResult as unknown as Weapon[]);
      } else {
        // Use real API for production
        const url = query 
          ? `${controller}api/weapons?q=${encodeURIComponent(query)}`
          : `${controller}api/weapons`;
        const response = await fetch(url);
        if (!response.ok) throw new Error('Failed to search weapons');
        const result = await response.json();
        setData(result);
      }
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Unknown error'));
      notifications.error('Error searching weapons');
    } finally {
      setIsLoading(false);
    }
  }, []); // Remove notifications from dependencies to prevent infinite loop

  useEffect(() => {
    const initSearch = async () => {
      await search();
    };
    initSearch();
  }, [search]);
  
  return { data, isLoading, error, search };
};

/**
 * Custom hook to get weapon by ID
 */
export const useGetWeaponsById = (weaponId: string) => {
  const [data, setData] = useState<Weapon | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const notifications = useNotifications();
  
  useEffect(() => {
    const fetchData = async () => {
      if (!weaponId) {
        setIsLoading(false);
        return;
      }
      
      try {
        if (useDummyData) {
          // Use dummy API for development
          const result = await dummyApi.getWeaponById(weaponId);
          setData(result as Weapon);
        } else {
          // Use real API for production
          const response = await fetch(`${controller}api/weapons/${weaponId}`);
          if (!response.ok) throw new Error('Failed to fetch weapon');
          const result = await response.json();
          setData(result);
        }
      } catch (err) {
        setError(err instanceof Error ? err : new Error('Unknown error'));
        notifications.error('Error loading weapon details');
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchData();
  }, [weaponId]); // Remove notifications from dependencies to prevent infinite loop
  
  return { data, isLoading, error };
};

/**
 * Custom hook to get weapon movements by weapon ID
 */
export const useGetWeaponMovementsByWeaponId = (weaponId: string) => {
  const [data, setData] = useState<WeaponMovement[] | null>(null);
  const [isLoading, setIsLoading] = useState(false); // Start as false, set to true only when fetching
  const [error, setError] = useState<Error | null>(null);
  const notifications = useNotifications();
  
  useEffect(() => {
    const fetchData = async () => {
      if (!weaponId || weaponId === "") {
        setIsLoading(false);
        return;
      }
      
      setIsLoading(true); // Only set loading when we have a valid ID
      
      try {
        if (useDummyData) {
          // Use dummy API for development
          const result = await dummyApi.getWeaponMovementsByWeaponId(weaponId);
          // Transform the data to match the WeaponMovement type (convert numeric id to string)
          const movements = result.map(item => ({
            ...item,
            id: String(item.id)
          }));
          setData(movements);
        } else {
          // Use real API for production
          const response = await fetch(`${controller}api/weapons/${weaponId}/movements`);
          if (!response.ok) throw new Error('Failed to fetch weapon movements');
          const result = await response.json();
          setData(result);
        }
      } catch (err) {
        setError(err instanceof Error ? err : new Error('An unknown error occurred'));
        notifications.error('Error loading weapon movements');
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchData();
  }, [weaponId]); // Remove notifications from dependencies to prevent infinite loop
  
  return { data, isLoading, error };
};