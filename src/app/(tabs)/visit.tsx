import { VisitTools } from "@/components/visit-tools";
import { useAuth } from "@/providers/auth";

export default function Visit() {
  const { session } = useAuth();
  return session ? <VisitTools key={session.user.id} /> : null;
}
