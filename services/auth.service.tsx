import { useNotifications } from "@/config/hooks/notification.hooks";
import { http } from "@sibaui/core";
import { AUTH as AUTH_PROXY } from "@/services/service";



const contoller = AUTH_PROXY;


export const useLogin = () => {
    return http.usePost(`${contoller}api/account/login`, useNotifications());
}

