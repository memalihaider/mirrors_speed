"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ShoppingCart, Package, CreditCard, CheckCircle, X } from "lucide-react";
import { Course } from "@prisma/client";
import Image from "next/image";
import toast from "react-hot-toast";
import BulkManualPaymentForm from "./BulkManualPaymentForm";

interface BulkCourseSelectorProps {
  courses: Course[];
}

const BulkCourseSelector = ({ courses }: BulkCourseSelectorProps) => {
  const [selectedCourses, setSelectedCourses] = useState<Course[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [showPaymentForm, setShowPaymentForm] = useState(false);

  const handleCourseToggle = (course: Course, checked: boolean) => {
    if (checked) {
      setSelectedCourses(prev => [...prev, course]);
    } else {
      setSelectedCourses(prev => prev.filter(c => c.id !== course.id));
    }
  };

  const totalPrice = selectedCourses.reduce((sum, course) => sum + (course.price || 0), 0);

  const handleProceedToPayment = () => {
    if (selectedCourses.length === 0) {
      toast.error("Please select at least one course");
      return;
    }
    setShowPaymentForm(true);
  };

  const handlePaymentSuccess = () => {
    setShowPaymentForm(false);
    setIsOpen(false);
    setSelectedCourses([]);
    toast.success("Bulk payment request submitted successfully!");
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogTrigger asChild>
          <Button 
            size="lg" 
            className="bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white shadow-lg"
          >
            <Package className="h-5 w-5 mr-2" />
            Buy Multiple Courses
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-2xl">
              <ShoppingCart className="h-6 w-6 text-purple-600" />
              Select Courses for Bulk Purchase
            </DialogTitle>
            <DialogDescription>
              Choose multiple courses and save with our bulk purchase option
            </DialogDescription>
          </DialogHeader>

          {!showPaymentForm ? (
            <div className="space-y-6">
              {/* Selected Courses Summary */}
              {selectedCourses.length > 0 && (
                <Card className="border-purple-200 bg-purple-50">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg text-purple-800">
                      Selected Courses ({selectedCourses.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2 mb-4">
                      {selectedCourses.map((course) => (
                        <Badge 
                          key={course.id} 
                          variant="secondary" 
                          className="bg-purple-100 text-purple-800 px-3 py-1"
                        >
                          {course.title}
                          <button
                            onClick={() => handleCourseToggle(course, false)}
                            className="ml-2 hover:text-purple-600"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </Badge>
                      ))}
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-lg font-semibold text-purple-800">
                        Total: PKR {totalPrice.toLocaleString()}
                      </span>
                      <Button 
                        onClick={handleProceedToPayment}
                        className="bg-purple-600 hover:bg-purple-700"
                      >
                        <CreditCard className="h-4 w-4 mr-2" />
                        Proceed to Payment
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Available Courses */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {courses.map((course) => {
                  const isSelected = selectedCourses.some(c => c.id === course.id);
                  return (
                    <Card 
                      key={course.id} 
                      className={`cursor-pointer transition-all duration-200 hover:shadow-lg ${
                        isSelected ? 'ring-2 ring-purple-500 bg-purple-50' : 'hover:shadow-md'
                      }`}
                      onClick={() => handleCourseToggle(course, !isSelected)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                          <Checkbox
                            checked={isSelected}
                            onChange={() => {}}
                            className="mt-1"
                          />
                          <div className="flex-1 min-w-0">
                            {course.imageUrl && (
                              <div className="relative w-full h-32 mb-3 rounded-lg overflow-hidden">
                                <Image
                                  src={course.imageUrl}
                                  alt={course.title}
                                  fill
                                  className="object-cover"
                                />
                              </div>
                            )}
                            <h3 className="font-semibold text-sm mb-2 line-clamp-2">
                              {course.title}
                            </h3>
                            {course.subtitle && (
                              <p className="text-xs text-gray-600 mb-2 line-clamp-2">
                                {course.subtitle}
                              </p>
                            )}
                            <div className="flex justify-between items-center">
                              <span className="font-bold text-purple-600">
                                PKR {course.price?.toLocaleString() || 'Free'}
                              </span>
                              {isSelected && (
                                <CheckCircle className="h-5 w-5 text-purple-600" />
                              )}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>

              {courses.length === 0 && (
                <div className="text-center py-8">
                  <Package className="h-16 w-16 mx-auto text-gray-400 mb-4" />
                  <p className="text-gray-600">No courses available for bulk purchase</p>
                </div>
              )}
            </div>
          ) : (
            <BulkManualPaymentForm
              selectedCourses={selectedCourses}
              totalPrice={totalPrice}
              onSuccess={handlePaymentSuccess}
              onCancel={() => setShowPaymentForm(false)}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default BulkCourseSelector;