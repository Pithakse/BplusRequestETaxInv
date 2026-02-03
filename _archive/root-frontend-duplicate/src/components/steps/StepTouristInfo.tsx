import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TouristData } from "@/types/invoice";
import { AlertCircle } from "lucide-react";
import { toast } from "sonner";

interface StepTouristInfoProps {
  onNext: (data: TouristData) => void;
  onBack: () => void;
  initialData?: TouristData;
}

export const StepTouristInfo = ({ onNext, onBack, initialData }: StepTouristInfoProps) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<TouristData>({
    defaultValues: initialData,
  });

  const onSubmit = (data: TouristData) => {
    if (!data.passportNo || data.passportNo.trim() === '') {
      toast.error("กรุณากรอกหมายเลข Passport");
      return;
    }
    onNext(data);
  };

  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="text-2xl">ข้อมูลนักท่องเที่ยว</CardTitle>
        <CardDescription>กรุณากรอกข้อมูลส่วนตัวของนักท่องเที่ยว</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="firstName">ชื่อ (First Name) <span className="text-red-500">*</span></Label>
              <Input
                id="firstName"
                {...register("firstName", { required: "กรุณากรอกชื่อ" })}
                placeholder="John"
              />
              {errors.firstName && (
                <div className="flex items-center gap-1 text-red-500 text-sm mt-1">
                  <AlertCircle className="h-4 w-4" />
                  {errors.firstName.message}
                </div>
              )}
            </div>
            <div>
              <Label htmlFor="lastName">นามสกุล (Last Name) <span className="text-red-500">*</span></Label>
              <Input
                id="lastName"
                {...register("lastName", { required: "กรุณากรอกนามสกุล" })}
                placeholder="Doe"
              />
              {errors.lastName && (
                <div className="flex items-center gap-1 text-red-500 text-sm mt-1">
                  <AlertCircle className="h-4 w-4" />
                  {errors.lastName.message}
                </div>
              )}
            </div>
          </div>

          <div>
            <Label htmlFor="country">ประเทศ (Country) <span className="text-red-500">*</span></Label>
            <Input
              id="country"
              {...register("country", { required: "กรุณากรอกประเทศ" })}
              placeholder="United States"
            />
            {errors.country && (
              <div className="flex items-center gap-1 text-red-500 text-sm mt-1">
                <AlertCircle className="h-4 w-4" />
                {errors.country.message}
              </div>
            )}
          </div>

          <div>
            <Label htmlFor="passportNo">หมายเลข Passport <span className="text-red-500">*</span></Label>
            <Input
              id="passportNo"
              {...register("passportNo", { required: "กรุณากรอกหมายเลข Passport" })}
              placeholder="A12345678"
            />
            {errors.passportNo && (
              <div className="flex items-center gap-1 text-red-500 text-sm mt-1">
                <AlertCircle className="h-4 w-4" />
                {errors.passportNo.message}
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label htmlFor="passportExpiryDate">วันหมดอายุ Passport</Label>
              <Input
                id="passportExpiryDate"
                type="date"
                {...register("passportExpiryDate")}
              />
            </div>
            <div>
              <Label htmlFor="entryDate">วันเข้าไทย</Label>
              <Input
                id="entryDate"
                type="date"
                {...register("entryDate")}
              />
            </div>
            <div>
              <Label htmlFor="exitDate">วันออกไทย</Label>
              <Input
                id="exitDate"
                type="date"
                {...register("exitDate")}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="email">อีเมล (Email)</Label>
            <Input
              id="email"
              type="email"
              {...register("email", {
                pattern: {
                  value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                  message: "รูปแบบอีเมลไม่ถูกต้อง"
                }
              })}
              placeholder="john.doe@example.com"
            />
            {errors.email && (
              <div className="flex items-center gap-1 text-red-500 text-sm mt-1">
                <AlertCircle className="h-4 w-4" />
                {errors.email.message}
              </div>
            )}
          </div>

          <div className="flex justify-between pt-4">
            <Button type="button" variant="outline" onClick={onBack}>
              ย้อนกลับ
            </Button>
            <Button type="submit">ถัดไป</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};
