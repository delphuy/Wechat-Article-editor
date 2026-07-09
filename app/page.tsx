import { redirect } from "next/navigation";

/** 自用工具：打开即进编辑器 */
export default function Home() {
  redirect("/editor");
}
