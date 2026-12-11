import { useNotifications } from "@/config/hooks/notification.hooks";
import { Category } from "@/types/category";
import { http } from "@/lib/http-client";
import { SUB as SUB_PROXY } from "@/services/service";



const contoller = SUB_PROXY;


export const useGetCategories =  () => {
    return http.useGet(`${contoller}api/category`, useNotifications());
}

export const useSearchCategories =  () => {
    return http.useDelayedGet<Category[]>(`${contoller}api/category`, useNotifications());
}

export const useGetCategoryById =  (categoryId: string) => {
    return http.useDelayedGet(`${contoller}api/category/${categoryId}`, useNotifications());
}
