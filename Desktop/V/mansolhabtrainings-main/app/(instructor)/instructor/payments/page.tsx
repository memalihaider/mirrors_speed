import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import PaymentRequestsManager from "@/components/instructor/PaymentRequestsManager";
import ExportPaymentDataButton from "@/components/instructor/ExportPaymentDataButton";
import QuizAnalytics from "@/components/instructor/QuizAnalytics";
import VideoAnalytics from "@/components/instructor/VideoAnalytics";
import { CreditCard, TrendingUp, Clock, CheckCircle, Brain, Monitor } from "lucide-react";
import { db } from "@/lib/db";

const PaymentsPage = async () => {
  const { userId } = await auth();

  if (!userId) {
    return redirect("/sign-in");
  }

  // Optimize database queries - use Promise.all to run them concurrently
  // and reduce the number of separate queries
  const [paymentRequestsWithStats, courses] = await Promise.all([
    // Single query to get all payment requests and calculate stats
    db.manualPaymentRequest.findMany({
      select: {
        id: true,
        status: true
      }
    }),
    // Get all courses for filter dropdown
    db.course.findMany({
      select: {
        id: true,
        title: true
      }
    })
  ]);

  // Calculate statistics from the single query result
  const totalRequests = paymentRequestsWithStats.length;
  const pendingPayments = paymentRequestsWithStats.filter(req => req.status === "pending").length;
  const approvedPayments = paymentRequestsWithStats.filter(req => req.status === "approved").length;
  const rejectedPayments = paymentRequestsWithStats.filter(req => req.status === "rejected").length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Hero Section */}
      <div className="relative overflow-hidden bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-800">
        <div className="absolute inset-0 bg-black/10"></div>
        <div className="relative px-3 sm:px-6 py-8 sm:py-12">
          <div className="max-w-7xl mx-auto">
            <div className="text-center">
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-3 sm:mb-4">
                Payment Management
              </h1>
              <p className="text-base sm:text-lg lg:text-xl text-blue-100 mb-4 sm:mb-6 max-w-2xl mx-auto px-4">
                Review and approve student payment requests for course access
              </p>

              {/* Export Button */}
              <div className="mb-6 sm:mb-8">
                <ExportPaymentDataButton />
              </div>

              {/* Stats Cards - Responsive Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6 mt-6 sm:mt-8">
                <div className="bg-white/10 backdrop-blur-sm rounded-lg sm:rounded-xl p-3 sm:p-4 lg:p-6 border border-white/20">
                  <div className="flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12 bg-blue-500/20 rounded-lg mx-auto mb-2 sm:mb-3 lg:mb-4">
                    <CreditCard className="h-4 w-4 sm:h-5 sm:w-5 lg:h-6 lg:w-6 text-white" />
                  </div>
                  <div className="text-lg sm:text-xl lg:text-2xl font-bold text-white">{totalRequests}</div>
                  <div className="text-blue-100 text-xs sm:text-sm">Total Requests</div>
                </div>

                <div className="bg-white/10 backdrop-blur-sm rounded-lg sm:rounded-xl p-3 sm:p-4 lg:p-6 border border-white/20">
                  <div className="flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12 bg-yellow-500/20 rounded-lg mx-auto mb-2 sm:mb-3 lg:mb-4">
                    <Clock className="h-4 w-4 sm:h-5 sm:w-5 lg:h-6 lg:w-6 text-white" />
                  </div>
                  <div className="text-lg sm:text-xl lg:text-2xl font-bold text-white">{pendingPayments}</div>
                  <div className="text-blue-100 text-xs sm:text-sm">Pending</div>
                </div>

                <div className="bg-white/10 backdrop-blur-sm rounded-lg sm:rounded-xl p-3 sm:p-4 lg:p-6 border border-white/20">
                  <div className="flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12 bg-green-500/20 rounded-lg mx-auto mb-2 sm:mb-3 lg:mb-4">
                    <CheckCircle className="h-4 w-4 sm:h-5 sm:w-5 lg:h-6 lg:w-6 text-white" />
                  </div>
                  <div className="text-lg sm:text-xl lg:text-2xl font-bold text-white">{approvedPayments}</div>
                  <div className="text-blue-100 text-xs sm:text-sm">Approved</div>
                </div>

                <div className="bg-white/10 backdrop-blur-sm rounded-lg sm:rounded-xl p-3 sm:p-4 lg:p-6 border border-white/20">
                  <div className="flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12 bg-red-500/20 rounded-lg mx-auto mb-2 sm:mb-3 lg:mb-4">
                    <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5 lg:h-6 lg:w-6 text-white" />
                  </div>
                  <div className="text-lg sm:text-xl lg:text-2xl font-bold text-white">{rejectedPayments}</div>
                  <div className="text-blue-100 text-xs sm:text-sm">Rejected</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
        {/* Payment Requests */}
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <PaymentRequestsManager courses={courses} />
          </div>
        </div>

       
      </div>
    </div>
  );
};

export default PaymentsPage;