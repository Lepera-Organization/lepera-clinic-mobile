import { router } from "expo-router";
import { OfflinePreparation } from "@/components/offline-preparation";
import { useAuth } from "@/providers/auth";
export default function PrepareScreen() {
  const { session } = useAuth();
  return <OfflinePreparation onBack={() => {
    if (router.canGoBack()) router.back(); else router.replace(session ? "/" : "/login");
  }} />;
}
