import { useAuth } from "../context/AuthContext";
import StudentDashboard from "./StudentDashboard";
import TeacherDashboard from "./TeacherDashboard";

export default function Dashboard() {
  const { role } = useAuth();
  return role === "teacher" ? <TeacherDashboard /> : <StudentDashboard />;
}