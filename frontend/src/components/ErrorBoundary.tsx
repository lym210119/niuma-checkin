import { Component, type ReactNode } from "react";
import { AlertTriangle, LogIn, RotateCcw } from "lucide-react";
import { authClient } from "@/auth/client";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

/**
 * 全局错误边界：捕获渲染异常，给出可操作的恢复入口，避免原始白屏。
 * 数据保存在服务端，不再提供“清除本地数据”，只重新加载或重新登录。
 */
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

  handleSignInAgain = async () => {
    try {
      await authClient.signOut();
    } finally {
      window.location.reload();
    }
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
              应用在渲染时遇到问题。你的数据保存在服务器上，重新登录不会丢失。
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
              <button onClick={() => void this.handleSignInAgain()} className="btn-primary">
                <LogIn className="h-4 w-4" />
                退出并重新登录
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
