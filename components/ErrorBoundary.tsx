"use client";

import { Component, type ReactNode } from "react";
import { AlertTriangle, RotateCcw, Trash2 } from "lucide-react";
import { clearAllData } from "@/lib/store";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

/** 全局客户端错误边界：捕获渲染异常，给出可操作的恢复入口，避免原始白屏 */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: "" };

  static getDerivedStateFromError(error: unknown): State {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : String(error),
    };
  }

  handleReload = () => {
    window.location.reload();
  };

  handleReset = () => {
    clearAllData();
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto flex min-h-screen w-full max-w-2xl items-center justify-center px-4 py-10">
          <div className="card w-full p-8 text-center">
            <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-500">
              <AlertTriangle className="h-6 w-6" />
            </span>
            <h1 className="text-lg font-semibold tracking-tight">页面出现异常</h1>
            <p className="mt-2 text-sm text-slate-500">
              应用在渲染时遇到问题。若此前导出过 JSON 备份，清除本地数据后可重新导入恢复。
            </p>
            {this.state.message && (
              <p className="mt-3 break-all rounded-lg bg-slate-50 p-2 text-left text-xs text-slate-400">
                {this.state.message}
              </p>
            )}
            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <button onClick={this.handleReload} className="btn-secondary">
                <RotateCcw className="h-4 w-4" />
                重新加载
              </button>
              <button
                onClick={this.handleReset}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-100"
              >
                <Trash2 className="h-4 w-4" />
                清除本地数据并重载
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
