import { call } from "./ipc";

export const getAppInfo = () => call("get_app_info");
export const getSystemInfo = () => call("get_system_info");
export const checkProcessingDependencies = () => call("check_processing_dependencies");
