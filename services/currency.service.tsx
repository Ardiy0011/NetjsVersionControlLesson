import { useNotifications } from "@/config/hooks/notification.hooks";
import { Currency } from "@/types/currency";
import { http } from "@/lib/http-client";
import { SUB as SUB_PROXY } from "@/services/service";



const contoller = SUB_PROXY;


export const useGetCurrencies =  () => {
    return http.useGet(`${contoller}api/currency`, useNotifications());
}

export const useSearchCurrencies =  () => {
    return http.useDelayedGet<Currency[]>(`${contoller}api/currency`, useNotifications());
}

export const useGetCurrencyById =  (currencyId: string) => {
    return http.useDelayedGet(`${contoller}api/currency/${currencyId}`, useNotifications());
}

