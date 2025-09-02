"use client";

import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { CheckCircle, XCircle, Eye, Clock, Mail, User, CreditCard, PlayCircle, BookOpen, TrendingUp, Package, Check } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import axios from "axios";
import toast from "react-hot-toast";
import Image from "next/image";
import PaymentSearchBar from "./PaymentSearchBar";
import { logger } from '@/lib/utils';

interface StudentProgress {
  totalSections: number;
  completedSections: number;
  progressPercentage: number;
  lastActivity: string | null;
  totalStudyTime: number;
  totalWatchTimeMinutes: number;
  totalVideoDurationMinutes: number;
  overallWatchPercentage: number;
  sectionProgress: {
    sectionId: string;
    sectionTitle: string;
    sectionPosition: number;
    isCompleted: boolean;
    completedAt: string;
    hasVideo: boolean;
    watchTimeSeconds: number;
    watchPercentage: number;
    lastWatchedAt: string | null;
  }[];
}

interface PaymentRequest {
  id: string;
  studentEmail: string;
  studentName: string;
  fatherName?: string;
  phoneNumber?: string;
  whatsappNumber?: string;
  cnicNumber?: string;
  dateOfBirth?: string;
  address?: string;
  city?: string;
  qualification?: string;
  occupation?: string;
  courseId: string;
  course: {
    title: string;
    price: number;
  };
  transactionImage: string;
  idCardFrontImage?: string;
  idCardBackImage?: string;
  personalPhoto?: string;
  bankDetails: string;
  notes?: string; // Add this new field
  bulkRequestId?: string;
  status: string;
  approvedBy?: string;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
  studentProgress?: StudentProgress;
}

interface PaymentRequestsManagerProps {
  courses: { id: string; title: string }[];
}

interface SearchFilters {
  searchTerm: string;
  status: string;
  courseId: string;
}

const PaymentRequestsManager = ({ courses }: PaymentRequestsManagerProps) => {
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [filteredRequests, setFilteredRequests] = useState<PaymentRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<PaymentRequest | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [selectedRequests, setSelectedRequests] = useState<string[]>([]);
  const [bulkActionLoading, setBulkActionLoading] = useState(false);

  const fetchPaymentRequests = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await axios.get("/api/instructor/payment-requests");
      setRequests(response.data);
      setFilteredRequests(response.data);
    } catch (error) {
      logger.error("Failed to fetch payment requests:", error);
      toast.error("Failed to load payment requests");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPaymentRequests();
  }, [fetchPaymentRequests]);

  // Handle search and filtering
  const handleSearch = useCallback((filters: SearchFilters) => {
    let filtered = [...requests];

    // Text search
    if (filters.searchTerm) {
      const searchLower = filters.searchTerm.toLowerCase();
      filtered = filtered.filter((request) =>
        request.studentName?.toLowerCase().includes(searchLower) ||
        request.studentEmail?.toLowerCase().includes(searchLower) ||
        request.course?.title?.toLowerCase().includes(searchLower) ||
        request.phoneNumber?.toLowerCase().includes(searchLower) ||
        request.city?.toLowerCase().includes(searchLower) ||
        request.cnicNumber?.toLowerCase().includes(searchLower) ||
        request.notes?.toLowerCase().includes(searchLower) // Add notes to search
      );
    }

    // Status filter - only apply if status has a value and is not 'all'
    if (filters.status && filters.status !== "all") {
      filtered = filtered.filter((request) => request.status === filters.status);
    }

    // Course filter - only apply if courseId has a value and is not 'all'
    if (filters.courseId && filters.courseId !== "all") {
      filtered = filtered.filter((request) => request.courseId === filters.courseId);
    }

    setFilteredRequests(filtered);
  }, [requests]);

  const handleApprove = async (requestId: string, courseId: string, studentEmail: string) => {
    setActionLoading(true);
    try {
      await axios.post(`/api/instructor/payment-requests/${requestId}/approve`, {
        courseId,
        studentEmail
      });
      toast.success("Payment approved and course access granted!");
      fetchPaymentRequests();
    } catch (error) {
      logger.error("Failed to approve payment:", error);
      toast.error("Failed to approve payment");
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async (requestId: string) => {
    if (!rejectionReason.trim()) {
      toast.error("Please provide a rejection reason");
      return;
    }

    setActionLoading(true);
    try {
      await axios.post(`/api/instructor/payment-requests/${requestId}/reject`, {
        reason: rejectionReason
      });
      toast.success("Payment request rejected");
      setRejectionReason("");
      setSelectedRequest(null);
      fetchPaymentRequests();
    } catch (error) {
      logger.error("Failed to reject payment:", error);
      toast.error("Failed to reject payment");
    } finally {
      setActionLoading(false);
    }
  };

  // Bulk selection functions
  const handleSelectRequest = (requestId: string, checked: boolean) => {
    if (checked) {
      setSelectedRequests(prev => [...prev, requestId]);
    } else {
      setSelectedRequests(prev => prev.filter(id => id !== requestId));
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      const pendingRequestIds = filteredRequests
        .filter(req => req.status === "pending")
        .map(req => req.id);
      setSelectedRequests(pendingRequestIds);
    } else {
      setSelectedRequests([]);
    }
  };

  const handleBulkApprove = async () => {
    if (selectedRequests.length === 0) {
      toast.error("Please select requests to approve");
      return;
    }

    setBulkActionLoading(true);
    try {
      // Group by bulk request ID if available
      const requestsToApprove = filteredRequests.filter(req => selectedRequests.includes(req.id));
      const bulkGroups = new Map<string, string[]>();

      requestsToApprove.forEach(req => {
        const bulkId = req.bulkRequestId || 'individual';
        if (!bulkGroups.has(bulkId)) {
          bulkGroups.set(bulkId, []);
        }
        bulkGroups.get(bulkId)!.push(req.id);
      });

      // Process each bulk group
      for (const [bulkId, requestIds] of Array.from(bulkGroups.entries())) {
        await axios.post('/api/instructor/payment-requests/bulk-approve', {
          requestIds,
          bulkRequestId: bulkId !== 'individual' ? bulkId : undefined
        });
      }

      toast.success(`Successfully approved ${selectedRequests.length} payment requests`);
      setSelectedRequests([]);
      fetchPaymentRequests();
    } catch (error) {
      logger.error("Failed to bulk approve:", error);
      toast.error("Failed to approve selected requests");
    } finally {
      setBulkActionLoading(false);
    }
  };

  // Group requests by bulk request ID for display
  const groupedRequests = filteredRequests.reduce((groups, request) => {
    const key = request.bulkRequestId || `individual-${request.id}`;
    if (!groups[key]) {
      groups[key] = [];
    }
    groups[key].push(request);
    return groups;
  }, {} as Record<string, PaymentRequest[]>);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return <Badge variant="outline" className="text-yellow-600 border-yellow-600"><Clock className="h-3 w-3 mr-1" />Pending</Badge>;
      case "approved":
        return <Badge variant="outline" className="text-green-600 border-green-600"><CheckCircle className="h-3 w-3 mr-1" />Approved</Badge>;
      case "rejected":
        return <Badge variant="outline" className="text-red-600 border-red-600"><XCircle className="h-3 w-3 mr-1" />Rejected</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const formatStudyTime = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  const getProgressBadge = (percentage: number) => {
    if (percentage === 0) return <Badge variant="outline" className="text-gray-600 border-gray-600">Not Started</Badge>;
    if (percentage < 25) return <Badge variant="outline" className="text-red-600 border-red-600">Just Started</Badge>;
    if (percentage < 50) return <Badge variant="outline" className="text-orange-600 border-orange-600">In Progress</Badge>;
    if (percentage < 75) return <Badge variant="outline" className="text-blue-600 border-blue-600">Good Progress</Badge>;
    if (percentage < 100) return <Badge variant="outline" className="text-purple-600 border-purple-600">Almost Done</Badge>;
    return <Badge variant="outline" className="text-green-600 border-green-600">Completed</Badge>;
  };

  // Add these helper functions
  const formatWatchTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  const getWatchProgressBadge = (percentage: number) => {
    if (percentage === 0) return <Badge variant="outline" className="text-gray-600 border-gray-600">Not Watched</Badge>;
    if (percentage < 25) return <Badge variant="outline" className="text-red-600 border-red-600">{percentage}% Watched</Badge>;
    if (percentage < 50) return <Badge variant="outline" className="text-orange-600 border-orange-600">{percentage}% Watched</Badge>;
    if (percentage < 75) return <Badge variant="outline" className="text-blue-600 border-blue-600">{percentage}% Watched</Badge>;
    if (percentage < 100) return <Badge variant="outline" className="text-purple-600 border-purple-600">{percentage}% Watched</Badge>;
    return <Badge variant="outline" className="text-green-600 border-green-600">Fully Watched</Badge>;
  };

  if (isLoading) {
    return <div className="flex justify-center p-8">Loading payment requests...</div>;
  }

  return (
    <div className="space-y-4 sm:space-y-6 px-2 sm:px-0">
      <PaymentSearchBar onSearch={handleSearch} courses={courses} />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Manual Payment Requests
          </CardTitle>
          <CardDescription>
            Review and approve student payment requests for course access
          </CardDescription>
        </CardHeader>
        <CardContent>
          {filteredRequests.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              {requests.length === 0 ? "No payment requests found" : "No payment requests found matching your criteria"}
            </div>
          ) : (
            <>
              {/* Bulk Actions Bar */}
              {filteredRequests.some(req => req.status === "pending") && (
                <div className="mb-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        <Checkbox
                          checked={selectedRequests.length > 0 && selectedRequests.length === filteredRequests.filter(req => req.status === "pending").length}
                          onCheckedChange={handleSelectAll}
                        />
                        <Label className="text-sm font-medium">
                          Select All Pending ({filteredRequests.filter(req => req.status === "pending").length})
                        </Label>
                      </div>
                      {selectedRequests.length > 0 && (
                        <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                          {selectedRequests.length} selected
                        </Badge>
                      )}
                    </div>
                    {selectedRequests.length > 0 && (
                      <Button
                        onClick={handleBulkApprove}
                        disabled={bulkActionLoading}
                        className="bg-green-600 hover:bg-green-700 text-white"
                      >
                        {bulkActionLoading ? (
                          <div className="flex items-center gap-2">
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            Processing...
                          </div>
                        ) : (
                          <>
                            <Package className="h-4 w-4 mr-2" />
                            Bulk Approve ({selectedRequests.length})
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                </div>
              )}
              {/* Desktop Table View */}
              <div className="hidden lg:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">
                        <Checkbox
                          checked={selectedRequests.length > 0 && selectedRequests.length === filteredRequests.filter(req => req.status === "pending").length}
                          onCheckedChange={handleSelectAll}
                        />
                      </TableHead>
                      <TableHead>Student</TableHead>
                      <TableHead>Course</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Progress</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredRequests.map((request) => (
                      <TableRow key={request.id} className={selectedRequests.includes(request.id) ? "bg-blue-50" : ""}>
                        <TableCell>
                          {request.status === "pending" && (
                            <Checkbox
                              checked={selectedRequests.includes(request.id)}
                              onCheckedChange={(checked) => handleSelectRequest(request.id, checked as boolean)}
                            />
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="flex flex-col">
                              <span className="font-medium">{request.studentName}</span>
                              <span className="text-sm text-gray-500">{request.studentEmail}</span>
                              {request.phoneNumber && (
                                <span className="text-xs text-gray-400">{request.phoneNumber}</span>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-medium">{request.course.title}</span>
                            <span className="text-sm text-gray-500">Course ID: {request.courseId}</span>
                            {request.bulkRequestId && (
                              <Badge variant="outline" className="text-xs mt-1 w-fit bg-purple-50 text-purple-700 border-purple-300">
                                <Package className="h-3 w-3 mr-1" />
                                Bulk Purchase
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="font-semibold">PKR {request.course.price}</span>
                        </TableCell>
                        <TableCell>
                          {request.studentProgress ? (
                            <div className="flex flex-col gap-1">
                              <div className="flex items-center gap-2">
                                <Progress value={request.studentProgress.progressPercentage} className="w-16 h-2" />
                                <span className="text-xs">{request.studentProgress.progressPercentage}%</span>
                              </div>
                              {getProgressBadge(request.studentProgress.progressPercentage)}
                            </div>
                          ) : (
                            <Badge variant="outline" className="text-gray-600 border-gray-600">No Progress</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          {getStatusBadge(request.status)}
                        </TableCell>
                        <TableCell>
                          <span className="text-sm">
                            {new Date(request.createdAt).toLocaleDateString()}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button variant="outline" size="sm">
                                  <Eye className="h-4 w-4 mr-1" />
                                  View
                                </Button>
                              </DialogTrigger>
                              <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                                <DialogHeader>
                                  <DialogTitle className="flex items-center gap-2">
                                    <User className="h-5 w-5" />
                                    Payment Request Details - {request.studentName}
                                  </DialogTitle>
                                </DialogHeader>
                                <div className="space-y-6">
                                  {/* Student Information */}
                                  <div className="bg-gray-50 p-3 sm:p-4 rounded-lg">
                                    <h3 className="font-semibold text-base sm:text-lg mb-3 flex items-center gap-2">
                                      <User className="h-4 w-4" />
                                      Student Information
                                    </h3>
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
                                      <div>
                                        <Label className="font-medium">Full Name</Label>
                                        <p className="text-sm">{request.studentName}</p>
                                      </div>
                                      <div>
                                        <Label className="font-medium">Email Address</Label>
                                        <p className="text-sm">{request.studentEmail}</p>
                                      </div>
                                      {request.fatherName && (
                                        <div>
                                          <Label className="font-medium">Father&apos;s Name</Label>
                                          <p className="text-sm">{request.fatherName}</p>
                                        </div>
                                      )}
                                      {request.phoneNumber && (
                                        <div>
                                          <Label className="font-medium">Phone Number</Label>
                                          <p className="text-sm">{request.phoneNumber}</p>
                                        </div>
                                      )}
                                      {request.whatsappNumber && (
                                        <div>
                                          <Label className="font-medium">WhatsApp Number</Label>
                                          <p className="text-sm">{request.whatsappNumber}</p>
                                        </div>
                                      )}
                                      {request.cnicNumber && (
                                        <div>
                                          <Label className="font-medium">CNIC Number</Label>
                                          <p className="text-sm">{request.cnicNumber}</p>
                                        </div>
                                      )}
                                      {request.dateOfBirth && (
                                        <div>
                                          <Label className="font-medium">Date of Birth</Label>
                                          <p className="text-sm">{new Date(request.dateOfBirth).toLocaleDateString()}</p>
                                        </div>
                                      )}
                                      {request.address && (
                                        <div>
                                          <Label className="font-medium">Address</Label>
                                          <p className="text-sm">{request.address}</p>
                                        </div>
                                      )}
                                      {request.city && (
                                        <div>
                                          <Label className="font-medium">City</Label>
                                          <p className="text-sm">{request.city}</p>
                                        </div>
                                      )}
                                      {request.qualification && (
                                        <div>
                                          <Label className="font-medium">Qualification</Label>
                                          <p className="text-sm">{request.qualification}</p>
                                        </div>
                                      )}
                                      {request.occupation && (
                                        <div>
                                          <Label className="font-medium">Occupation</Label>
                                          <p className="text-sm">{request.occupation}</p>
                                        </div>
                                      )}
                                      {request.notes && (
                                        <div>
                                          <Label className="font-medium">Notes</Label>
                                          <p className="text-sm ">{request.notes}</p>
                                        </div>
                                      )}
                                    </div>
                                  </div>

                                  {/* Course Information */}
                                  <div className="bg-blue-50 p-3 sm:p-4 rounded-lg">
                                    <h3 className="font-semibold text-base sm:text-lg mb-3 flex items-center gap-2">
                                      <BookOpen className="h-4 w-4" />
                                      Course Information
                                    </h3>
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
                                      <div>
                                        <Label className="font-medium">Course Title</Label>
                                        <p className="text-sm">{request.course.title}</p>
                                      </div>
                                      <div>
                                        <Label className="font-medium">Course ID</Label>
                                        <p className="text-sm">{request.courseId}</p>
                                      </div>
                                      <div>
                                        <Label className="font-medium">Course Price</Label>
                                        <p className="text-sm font-semibold">PKR {request.course.price}</p>
                                      </div>
                                      <div>
                                        <Label className="font-medium">Payment Status</Label>
                                        <div className="mt-1">{getStatusBadge(request.status)}</div>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Payment Information */}
                                  <div className="bg-green-50 p-3 sm:p-4 rounded-lg">
                                    <h3 className="font-semibold text-base sm:text-lg mb-3 flex items-center gap-2">
                                      <CreditCard className="h-4 w-4" />
                                      Payment Information
                                    </h3>
                                    <div className="space-y-3 sm:space-y-4">
                                      <div>
                                        <Label className="font-medium text-sm">Bank Details</Label>
                                        <p className="text-sm whitespace-pre-wrap break-words">{request.bankDetails}</p>
                                      </div>

                                      {request.transactionImage && (
                                        <div>
                                          <Label className="font-medium text-sm">Transaction Proof</Label>
                                          <div className="mt-2">
                                            <Image
                                              src={request.transactionImage}
                                              alt="Transaction proof"
                                              width={400}
                                              height={300}
                                              className="rounded border shadow-sm w-full max-w-sm h-auto"
                                            />
                                          </div>
                                        </div>
                                      )}

                                      {/* Identity Verification Images */}
                                      <div className="space-y-4">
                                        <Label className="font-medium text-sm text-blue-700">Identity Verification Documents</Label>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                          {request.idCardFrontImage && (
                                            <div>
                                              <Label className="font-medium text-xs text-gray-600">ID Card Front</Label>
                                              <div className="mt-2">
                                                <Image
                                                  src={request.idCardFrontImage}
                                                  alt="ID Card Front"
                                                  width={300}
                                                  height={200}
                                                  className="rounded border shadow-sm w-full h-auto"
                                                />
                                              </div>
                                            </div>
                                          )}

                                          {request.idCardBackImage && (
                                            <div>
                                              <Label className="font-medium text-xs text-gray-600">ID Card Back</Label>
                                              <div className="mt-2">
                                                <Image
                                                  src={request.idCardBackImage}
                                                  alt="ID Card Back"
                                                  width={300}
                                                  height={200}
                                                  className="rounded border shadow-sm w-full h-auto"
                                                />
                                              </div>
                                            </div>
                                          )}
                                        </div>

                                        {request.personalPhoto && (
                                          <div className="max-w-xs">
                                            <Label className="font-medium text-xs text-gray-600">Personal Photo</Label>
                                            <div className="mt-2">
                                              <Image
                                                src={request.personalPhoto}
                                                alt="Personal Photo"
                                                width={200}
                                                height={250}
                                                className="rounded border shadow-sm w-full h-auto"
                                              />
                                            </div>
                                          </div>
                                        )}
                                      </div>
                                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
                                        <div>
                                          <Label className="font-medium">Request Date</Label>
                                          <p className="text-sm">{new Date(request.createdAt).toLocaleString()}</p>
                                        </div>
                                        <div>
                                          <Label className="font-medium">Last Updated</Label>
                                          <p className="text-sm">{new Date(request.updatedAt).toLocaleString()}</p>
                                        </div>
                                      </div>
                                      {request.approvedBy && (
                                        <div>
                                          <Label className="font-medium">Approved By</Label>
                                          <p className="text-sm">{request.approvedBy}</p>
                                        </div>
                                      )}
                                      {request.rejectionReason && (
                                        <div>
                                          <Label className="font-medium">Rejection Reason</Label>
                                          <p className="text-sm text-red-600">{request.rejectionReason}</p>
                                        </div>
                                      )}
                                    </div>
                                  </div>

                                  {/* Student Progress (if available) */}
                                  {request.studentProgress && (
                                    <div className="bg-purple-50 p-3 sm:p-4 rounded-lg">
                                      <h3 className="font-semibold text-base sm:text-lg mb-3 flex items-center gap-2">
                                        <TrendingUp className="h-4 w-4" />
                                        Learning Progress
                                      </h3>
                                      <div className="space-y-3 sm:space-y-4">
                                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
                                          <div>
                                            <Label className="font-medium text-sm">Overall Progress</Label>
                                            <div className="flex items-center gap-2 mt-1">
                                              <Progress value={request.studentProgress.progressPercentage} className="flex-1" />
                                              <span className="text-sm font-medium">{request.studentProgress.progressPercentage}%</span>
                                            </div>
                                            <div className="mt-1 scale-90 origin-left">{getProgressBadge(request.studentProgress.progressPercentage)}</div>
                                          </div>
                                          <div>
                                            <Label className="font-medium text-sm">Video Watch Progress</Label>
                                            <div className="flex items-center gap-2 mt-1">
                                              <Progress value={request.studentProgress.overallWatchPercentage} className="flex-1" />
                                              <span className="text-sm font-medium">{request.studentProgress.overallWatchPercentage}%</span>
                                            </div>
                                            <div className="mt-1 scale-90 origin-left">{getWatchProgressBadge(request.studentProgress.overallWatchPercentage)}</div>
                                          </div>
                                        </div>
                                        <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                                          <div>
                                            <Label className="font-medium">Completed Sections</Label>
                                            <p className="text-sm">{request.studentProgress.completedSections} / {request.studentProgress.totalSections}</p>
                                          </div>
                                          <div>
                                            <Label className="font-medium">Total Study Time</Label>
                                            <p className="text-sm">{formatStudyTime(request.studentProgress.totalStudyTime)}</p>
                                          </div>
                                          <div>
                                            <Label className="font-medium">Video Watch Time</Label>
                                            <p className="text-sm">{formatWatchTime(request.studentProgress.totalWatchTimeMinutes * 60)}</p>
                                          </div>
                                          <div>
                                            <Label className="font-medium">Last Activity</Label>
                                            <p className="text-sm">
                                              {request.studentProgress.lastActivity
                                                ? new Date(request.studentProgress.lastActivity).toLocaleDateString()
                                                : 'No activity'
                                              }
                                            </p>
                                          </div>
                                        </div>

                                        {/* Section Progress Details */}
                                        {request.studentProgress.sectionProgress && request.studentProgress.sectionProgress.length > 0 && (
                                          <div>
                                            <Label className="font-medium">Section-wise Progress</Label>
                                            <div className="mt-2 space-y-2 max-h-40 overflow-y-auto">
                                              {request.studentProgress.sectionProgress.map((section) => (
                                                <div key={section.sectionId} className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-2 bg-white rounded border gap-2">
                                                  <div className="flex-1">
                                                    <p className="text-sm font-medium">{section.sectionTitle}</p>
                                                    <p className="text-xs text-gray-500">Position: {section.sectionPosition}</p>
                                                  </div>
                                                  <div className="flex items-center gap-2">
                                                    {section.hasVideo && (
                                                      <div className="text-xs">
                                                        <PlayCircle className="h-3 w-3 inline mr-1" />
                                                        {section.watchPercentage}% watched
                                                      </div>
                                                    )}
                                                    <Badge variant={section.isCompleted ? "default" : "outline"} className="text-xs">
                                                      {section.isCompleted ? "Completed" : "Pending"}
                                                    </Badge>
                                                  </div>
                                                </div>
                                              ))}
                                            </div>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </DialogContent>
                            </Dialog>

                            {request.status === "pending" && (
                              <>
                                <Button
                                  size="sm"
                                  onClick={() => handleApprove(request.id, request.courseId, request.studentEmail)}
                                  disabled={actionLoading}
                                >
                                  <CheckCircle className="h-4 w-4 mr-1" />
                                  Approve
                                </Button>
                                <Dialog>
                                  <DialogTrigger asChild>
                                    <Button variant="destructive" size="sm">
                                      <XCircle className="h-4 w-4 mr-1" />
                                      Reject
                                    </Button>
                                  </DialogTrigger>
                                  <DialogContent>
                                    <DialogHeader>
                                      <DialogTitle>Reject Payment Request</DialogTitle>
                                    </DialogHeader>
                                    <div className="space-y-4">
                                      <div>
                                        <Label htmlFor="reason">Rejection Reason</Label>
                                        <Textarea
                                          id="reason"
                                          value={rejectionReason}
                                          onChange={(e) => setRejectionReason(e.target.value)}
                                          placeholder="Please provide a reason for rejection..."
                                        />
                                      </div>
                                      <div className="flex justify-end gap-2">
                                        <Button variant="outline" onClick={() => setRejectionReason("")}>
                                          Cancel
                                        </Button>
                                        <Button
                                          variant="destructive"
                                          onClick={() => handleReject(request.id)}
                                          disabled={actionLoading}
                                        >
                                          Reject
                                        </Button>
                                      </div>
                                    </div>
                                  </DialogContent>
                                </Dialog>
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile Card View */}
              <div className="lg:hidden space-y-2">
                {filteredRequests.map((request) => (
                  <div key={request.id} className="bg-gray-50 rounded-lg p-2 sm:p-3 border">
                    <div className="space-y-2">
                      {/* Student Info - Always stacked on very small screens */}
                      <div className="space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <h3 className="font-medium text-xs sm:text-sm truncate">{request.studentName}</h3>
                            <p className="text-xs text-gray-600 truncate">{request.studentEmail}</p>
                          </div>
                          <div className="flex-shrink-0">
                            {getStatusBadge(request.status)}
                          </div>
                        </div>
                        {request.phoneNumber && (
                          <p className="text-xs text-gray-500 truncate">{request.phoneNumber}</p>
                        )}
                      </div>

                      {/* Course Info - Ultra compact for narrow screens */}
                      <div className="bg-white p-2 rounded border">
                        <div className="space-y-1">
                          <p className="font-medium text-xs leading-tight line-clamp-2">{request.course.title}</p>
                          <div className="flex flex-col xs:flex-row xs:justify-between xs:items-center gap-1">
                            <p className="text-xs text-gray-500 truncate">ID: {request.courseId.slice(0, 6)}...</p>
                            <p className="font-semibold text-xs whitespace-nowrap">PKR {request.course.price.toLocaleString()}</p>
                          </div>
                        </div>
                      </div>

                      {/* Progress - Ultra compact version */}
                      {request.studentProgress ? (
                        <div className="bg-white p-2 rounded border">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <Progress value={request.studentProgress.progressPercentage} className="flex-1 h-1" />
                              <span className="text-xs font-medium whitespace-nowrap">{request.studentProgress.progressPercentage}%</span>
                            </div>
                            <div className="flex justify-center">
                              <div className="scale-90 origin-center">
                                {getProgressBadge(request.studentProgress.progressPercentage)}
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="bg-white p-2 rounded border text-center">
                          <div className="scale-90 origin-center inline-block">
                            <Badge variant="outline" className="text-gray-600 border-gray-600 text-xs">No Progress</Badge>
                          </div>
                        </div>
                      )}

                      {/* Date - Ultra compact */}
                      <div className="text-xs text-gray-500 text-center py-1">
                        {new Date(request.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: '2-digit'
                        })}
                      </div>

                      {/* Actions - Optimized for narrow screens */}
                      <div className="flex flex-col gap-1.5 pt-2 border-t">
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button variant="outline" size="sm" className="w-full text-xs h-8">
                              <Eye className="h-3 w-3 mr-1" />
                              View
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="w-[95vw] max-w-4xl max-h-[85vh] overflow-y-auto mx-auto">
                            <DialogHeader>
                              <DialogTitle className="flex items-center gap-2">
                                <User className="h-5 w-5" />
                                Payment Request Details - {request.studentName}
                              </DialogTitle>
                            </DialogHeader>
                            <div className="space-y-6">
                              {/* Student Information */}
                              <div className="bg-gray-50 p-4 rounded-lg">
                                <h3 className="font-semibold text-lg mb-3 flex items-center gap-2">
                                  <User className="h-4 w-4" />
                                  Student Information
                                </h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                  <div>
                                    <Label className="font-medium">Full Name</Label>
                                    <p className="text-sm">{request.studentName}</p>
                                  </div>
                                  <div>
                                    <Label className="font-medium">Email Address</Label>
                                    <p className="text-sm">{request.studentEmail}</p>
                                  </div>
                                  {request.fatherName && (
                                    <div>
                                      <Label className="font-medium">Father&apos;s Name</Label>
                                      <p className="text-sm">{request.fatherName}</p>
                                    </div>
                                  )}
                                  {request.phoneNumber && (
                                    <div>
                                      <Label className="font-medium">Phone Number</Label>
                                      <p className="text-sm">{request.phoneNumber}</p>
                                    </div>
                                  )}
                                  {request.whatsappNumber && (
                                    <div>
                                      <Label className="font-medium">WhatsApp Number</Label>
                                      <p className="text-sm">{request.whatsappNumber}</p>
                                    </div>
                                  )}
                                  {request.cnicNumber && (
                                    <div>
                                      <Label className="font-medium">CNIC Number</Label>
                                      <p className="text-sm">{request.cnicNumber}</p>
                                    </div>
                                  )}
                                  {request.dateOfBirth && (
                                    <div>
                                      <Label className="font-medium">Date of Birth</Label>
                                      <p className="text-sm">{new Date(request.dateOfBirth).toLocaleDateString()}</p>
                                    </div>
                                  )}
                                  {request.address && (
                                    <div>
                                      <Label className="font-medium">Address</Label>
                                      <p className="text-sm">{request.address}</p>
                                    </div>
                                  )}
                                  {request.city && (
                                    <div>
                                      <Label className="font-medium">City</Label>
                                      <p className="text-sm">{request.city}</p>
                                    </div>
                                  )}
                                  {request.qualification && (
                                    <div>
                                      <Label className="font-medium">Qualification</Label>
                                      <p className="text-sm">{request.qualification}</p>
                                    </div>
                                  )}
                                  {request.occupation && (
                                    <div>
                                      <Label className="font-medium">Occupation</Label>
                                      <p className="text-sm">{request.occupation}</p>
                                    </div>
                                  )}
                                  {request.notes && (
                                    <div>
                                      <Label className="font-medium">Notes</Label>
                                      <p className="text-sm ">{request.notes}</p>
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Course Information */}
                              <div className="bg-blue-50 p-4 rounded-lg">
                                <h3 className="font-semibold text-lg mb-3 flex items-center gap-2">
                                  <BookOpen className="h-4 w-4" />
                                  Course Information
                                </h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                  <div>
                                    <Label className="font-medium">Course Title</Label>
                                    <p className="text-sm">{request.course.title}</p>
                                  </div>
                                  <div>
                                    <Label className="font-medium">Course ID</Label>
                                    <p className="text-sm">{request.courseId}</p>
                                  </div>
                                  <div>
                                    <Label className="font-medium">Course Price</Label>
                                    <p className="text-sm font-semibold">PKR {request.course.price}</p>
                                  </div>
                                  <div>
                                    <Label className="font-medium">Payment Status</Label>
                                    <div className="mt-1">{getStatusBadge(request.status)}</div>
                                  </div>
                                </div>
                              </div>

                              {/* Payment Information */}
                              <div className="bg-green-50 p-4 rounded-lg">
                                <h3 className="font-semibold text-lg mb-3 flex items-center gap-2">
                                  <CreditCard className="h-4 w-4" />
                                  Payment Information
                                </h3>
                                <div className="space-y-4">
                                  <div>
                                    <Label className="font-medium">Bank Details</Label>
                                    <p className="text-sm whitespace-pre-wrap">{request.bankDetails}</p>
                                  </div>

                                  {request.transactionImage && (
                                    <div>
                                      <Label className="font-medium">Transaction Proof</Label>
                                      <div className="mt-2">
                                        <Image
                                          src={request.transactionImage}
                                          alt="Transaction proof"
                                          width={400}
                                          height={300}
                                          className="rounded border shadow-sm max-w-full h-auto"
                                        />
                                      </div>
                                    </div>
                                  )}

                                  {/* Identity Verification Images */}
                                  <div className="space-y-4">
                                    <Label className="font-medium text-blue-700">Identity Verification Documents</Label>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                      {request.idCardFrontImage && (
                                        <div>
                                          <Label className="font-medium text-xs text-gray-600">ID Card Front</Label>
                                          <div className="mt-2">
                                            <Image
                                              src={request.idCardFrontImage}
                                              alt="ID Card Front"
                                              width={300}
                                              height={200}
                                              className="rounded border shadow-sm w-full h-auto"
                                            />
                                          </div>
                                        </div>
                                      )}

                                      {request.idCardBackImage && (
                                        <div>
                                          <Label className="font-medium text-xs text-gray-600">ID Card Back</Label>
                                          <div className="mt-2">
                                            <Image
                                              src={request.idCardBackImage}
                                              alt="ID Card Back"
                                              width={300}
                                              height={200}
                                              className="rounded border shadow-sm w-full h-auto"
                                            />
                                          </div>
                                        </div>
                                      )}
                                    </div>

                                    {request.personalPhoto && (
                                      <div className="max-w-xs">
                                        <Label className="font-medium text-xs text-gray-600">Personal Photo</Label>
                                        <div className="mt-2">
                                          <Image
                                            src={request.personalPhoto}
                                            alt="Personal Photo"
                                            width={200}
                                            height={250}
                                            className="rounded border shadow-sm w-full h-auto"
                                          />
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                      <Label className="font-medium">Request Date</Label>
                                      <p className="text-sm">{new Date(request.createdAt).toLocaleString()}</p>
                                    </div>
                                    <div>
                                      <Label className="font-medium">Last Updated</Label>
                                      <p className="text-sm">{new Date(request.updatedAt).toLocaleString()}</p>
                                    </div>
                                  </div>
                                  {request.approvedBy && (
                                    <div>
                                      <Label className="font-medium">Approved By</Label>
                                      <p className="text-sm">{request.approvedBy}</p>
                                    </div>
                                  )}
                                  {request.rejectionReason && (
                                    <div>
                                      <Label className="font-medium">Rejection Reason</Label>
                                      <p className="text-sm text-red-600">{request.rejectionReason}</p>
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Student Progress (if available) */}
                              {request.studentProgress && (
                                <div className="bg-purple-50 p-4 rounded-lg">
                                  <h3 className="font-semibold text-lg mb-3 flex items-center gap-2">
                                    <TrendingUp className="h-4 w-4" />
                                    Learning Progress
                                  </h3>
                                  <div className="space-y-4">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                      <div>
                                        <Label className="font-medium">Overall Progress</Label>
                                        <div className="flex items-center gap-2 mt-1">
                                          <Progress value={request.studentProgress.progressPercentage} className="flex-1" />
                                          <span className="text-sm font-medium">{request.studentProgress.progressPercentage}%</span>
                                        </div>
                                        <div className="mt-1">{getProgressBadge(request.studentProgress.progressPercentage)}</div>
                                      </div>
                                      <div>
                                        <Label className="font-medium">Video Watch Progress</Label>
                                        <div className="flex items-center gap-2 mt-1">
                                          <Progress value={request.studentProgress.overallWatchPercentage} className="flex-1" />
                                          <span className="text-sm font-medium">{request.studentProgress.overallWatchPercentage}%</span>
                                        </div>
                                        <div className="mt-1">{getWatchProgressBadge(request.studentProgress.overallWatchPercentage)}</div>
                                      </div>
                                    </div>
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                      <div>
                                        <Label className="font-medium">Completed Sections</Label>
                                        <p className="text-sm">{request.studentProgress.completedSections} / {request.studentProgress.totalSections}</p>
                                      </div>
                                      <div>
                                        <Label className="font-medium">Total Study Time</Label>
                                        <p className="text-sm">{formatStudyTime(request.studentProgress.totalStudyTime)}</p>
                                      </div>
                                      <div>
                                        <Label className="font-medium">Video Watch Time</Label>
                                        <p className="text-sm">{formatWatchTime(request.studentProgress.totalWatchTimeMinutes * 60)}</p>
                                      </div>
                                      <div>
                                        <Label className="font-medium">Last Activity</Label>
                                        <p className="text-sm">
                                          {request.studentProgress.lastActivity
                                            ? new Date(request.studentProgress.lastActivity).toLocaleDateString()
                                            : 'No activity'
                                          }
                                        </p>
                                      </div>
                                    </div>

                                    {/* Section Progress Details */}
                                    {request.studentProgress.sectionProgress && request.studentProgress.sectionProgress.length > 0 && (
                                      <div>
                                        <Label className="font-medium">Section-wise Progress</Label>
                                        <div className="mt-2 space-y-2 max-h-40 overflow-y-auto">
                                          {request.studentProgress.sectionProgress.map((section) => (
                                            <div key={section.sectionId} className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-2 bg-white rounded border gap-2">
                                              <div className="flex-1">
                                                <p className="text-sm font-medium">{section.sectionTitle}</p>
                                                <p className="text-xs text-gray-500">Position: {section.sectionPosition}</p>
                                              </div>
                                              <div className="flex items-center gap-2">
                                                {section.hasVideo && (
                                                  <div className="text-xs">
                                                    <PlayCircle className="h-3 w-3 inline mr-1" />
                                                    {section.watchPercentage}% watched
                                                  </div>
                                                )}
                                                <Badge variant={section.isCompleted ? "default" : "outline"} className="text-xs">
                                                  {section.isCompleted ? "Completed" : "Pending"}
                                                </Badge>
                                              </div>
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          </DialogContent>
                        </Dialog>

                        {request.status === "pending" && (
                          <div className="flex flex-col xs:flex-row gap-1.5">
                            <Button
                              size="sm"
                              onClick={() => handleApprove(request.id, request.courseId, request.studentEmail)}
                              disabled={actionLoading}
                              className="flex-1 text-xs h-8"
                            >
                              <CheckCircle className="h-3 w-3 mr-1" />
                              Approve
                            </Button>
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button variant="destructive" size="sm" className="flex-1 text-xs h-8">
                                  <XCircle className="h-3 w-3 mr-1" />
                                  Reject
                                </Button>
                              </DialogTrigger>
                              <DialogContent className="w-[95vw] max-w-md mx-auto">
                                <DialogHeader>
                                  <DialogTitle className="text-base">Reject Payment Request</DialogTitle>
                                </DialogHeader>
                                <div className="space-y-3">
                                  <div>
                                    <Label htmlFor="reason" className="text-sm">Rejection Reason</Label>
                                    <Textarea
                                      id="reason"
                                      value={rejectionReason}
                                      onChange={(e) => setRejectionReason(e.target.value)}
                                      placeholder="Please provide a reason for rejection..."
                                      className="text-sm min-h-[80px]"
                                    />
                                  </div>
                                  <div className="flex flex-col gap-2">
                                    <Button
                                      variant="outline"
                                      onClick={() => setRejectionReason("")}
                                      className="w-full text-sm h-9"
                                    >
                                      Cancel
                                    </Button>
                                    <Button
                                      variant="destructive"
                                      onClick={() => handleReject(request.id)}
                                      disabled={actionLoading}
                                      className="w-full text-sm h-9"
                                    >
                                      Reject
                                    </Button>
                                  </div>
                                </div>
                              </DialogContent>
                            </Dialog>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default PaymentRequestsManager;