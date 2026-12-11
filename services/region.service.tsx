import { useNotifications } from "@/config/hooks/notification.hooks";
import { Region } from "@/types/region";
import { http } from "@/lib/http-client";
import { SUB as SUB_PROXY } from "@/services/service";



const contoller = SUB_PROXY;


export const useGetRegions =  () => {
    return http.useGet(`${contoller}api/region`, useNotifications());
}

export const useSearchRegions =  () => {
    return http.useDelayedGet<Region[]>(`${contoller}api/region`, useNotifications());
}

export const useGetRegionById =  (regionId: string) => {
    return http.useDelayedGet(`${contoller}api/region/${regionId}`, useNotifications());
}
