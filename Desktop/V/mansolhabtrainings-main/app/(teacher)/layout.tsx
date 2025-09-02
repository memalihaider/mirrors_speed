import Topbar from "@/components/layout/Topbar";
import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";


export default async function TeacherLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { userId } = await auth();

  if (!userId) {
    return redirect("/sign-in");
  }

  const user = await currentUser();
  const email = user?.primaryEmailAddress?.emailAddress || user?.emailAddresses?.[0]?.emailAddress;

  if (!email) {
    return redirect("/teacher/not-authorized");
  }

  const teacher = await db.teacher.findUnique({
    where: { email },
  });

  if (!teacher || !teacher.isActive) {
    return redirect("/teacher/not-authorized");
  }

  return (
    <>
      <Topbar />
      {children}
    </>
  );
}