import { createContext, useContext, type ReactNode } from "react";
import type { DataProvider } from "./provider";

/** local：免注册本地模式（浏览器存储）；cloud：已登录，使用后端 API */
export type DataMode = "local" | "cloud";

interface DataScope {
  provider: DataProvider;
  mode: DataMode;
}

const DataContext = createContext<DataScope | null>(null);

export function DataProviderScope({
  mode,
  provider,
  children,
}: {
  mode: DataMode;
  provider: DataProvider;
  children: ReactNode;
}) {
  return <DataContext.Provider value={{ mode, provider }}>{children}</DataContext.Provider>;
}

/** 取当前数据接口：未登录是本地存储实现，已登录是 HTTP 实现 */
export function useData(): DataProvider {
  const scope = useContext(DataContext);
  if (!scope) throw new Error("useData 必须在 DataProviderScope 内使用");
  return scope.provider;
}

export function useDataMode(): DataMode {
  const scope = useContext(DataContext);
  if (!scope) throw new Error("useDataMode 必须在 DataProviderScope 内使用");
  return scope.mode;
}
