import { Card } from "@/components/ui/card";
import { Loader2 } from "lucide-react";

export const QrLoadingScreen = () => (
  <div className="min-h-screen bg-background flex items-center justify-center px-4">
    <Card className="p-8 text-center max-w-md">
      <Loader2 className="w-16 h-16 animate-spin mx-auto mb-4 text-primary" />
      <h2 className="text-xl font-semibold mb-2">กำลังตรวจสอบข้อมูล</h2>
      <p className="text-muted-foreground">กำลังอ่านข้อมูลจาก QR Code...</p>
    </Card>
  </div>
);
