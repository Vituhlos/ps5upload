// The Mac app's window has no title bar of its own (src-tauri/src/pip_window.rs builds the main
// window with an overlay title bar): its close, minimise and zoom buttons lie over the top of the
// sidebar, and the empty parts of the top row drag the window.

import { isIOS } from "./platform";
import { isTauriEnv } from "./tauriEnv";

/** Whether the window's own buttons lie over the page: the Mac app, not a browser on a Mac and not
 *  an iPad (which calls itself a Mac). */
export function hasMacTitleBar(): boolean {
  if (!isTauriEnv() || typeof navigator === "undefined") return false;
  return /Macintosh/.test(navigator.userAgent || "") && !isIOS();
}
