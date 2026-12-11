import { useState, useEffect } from 'react';
import { dummyApi } from './dummyApi.service';
import { Country } from '@/types/country';

export function useGetCountries() {
    const [data, setData] = useState<Country[]>([]);
    const [loading, setLoading] = useState(true);
    useEffect(() => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        dummyApi.getCountries().then((countries: any[]) => {
            const mappedCountries: Country[] = countries.map((country) => ({
                ...country,
                id: String(country.id),
            }));
            setData(mappedCountries);
            setLoading(false);
        });
    }, []);
    return { data, loading };
}

export function useSearchCountries() {
    // For demo, same as useGetCountries
    return useGetCountries();
}

export function useGetCountryById(countryId: number) {
    const [data, setData] = useState<Country | undefined>(undefined);
    const [loading, setLoading] = useState(true);
    useEffect(() => {
        dummyApi.getCountryById(countryId).then((country) => {
            if (country) {
                const mappedCountry: Country = {
                    ...country,
                    id: String(country.id),
                };
                setData(mappedCountry);
            } else {
                setData(undefined);
            }
            setLoading(false);
        });
    }, [countryId]);
    return { data, loading };
}
