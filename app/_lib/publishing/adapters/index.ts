import type { PublishAdapter } from "../types";
import { wechatAdapter } from "./wechat";

export function getWeChatAdapter(): PublishAdapter {
  return wechatAdapter;
}
