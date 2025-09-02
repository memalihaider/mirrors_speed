import Topbar from "@/components/layout/Topbar";
import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";

const InstructorLayout = async ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const { userId } = await auth();

  if (!userId) {
    return redirect("/sign-in");
  }

  // Use Clerk to get the authenticated user's email instead of querying a non-existent User model
  const user = await currentUser();
  const email = user?.primaryEmailAddress?.emailAddress || user?.emailAddresses?.[0]?.emailAddress;

  if (!email) {
    return redirect("/sign-in");
  }
  
  const instructorEmails = process.env.INSTRUCTOR_EMAILS?.split(",").map((e) => e.trim()) || [];
  if (!instructorEmails.includes(email)) {
    return redirect("/instructor/not-authorized");
  }

  return (
    <>
      <Topbar />
      {children}
    </>
  );
};

export default InstructorLayout;
