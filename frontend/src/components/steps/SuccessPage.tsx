import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CheckCircle, Info } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { posStoreService } from "@/services/pos-store.service";

interface SuccessPageProps {
  isFromQr?: boolean;
  posTaxId?: string;
  branchNo?: string;
}

export const SuccessPage = ({ isFromQr = false, posTaxId, branchNo }: SuccessPageProps) => {
  const { t } = useLanguage();
  const [storeInfo, setStoreInfo] = useState<{
    storeName: string;
    supportMessage: string;
    phone: string;
    email: string;
  } | null>(null);

  useEffect(() => {
    if (posTaxId && branchNo) {
      posStoreService.getPosStoreInfo(posTaxId, branchNo)
        .then(setStoreInfo)
        .catch((error) => {
          console.error('Failed to load store info:', error);
        });
    }
  }, [posTaxId, branchNo]);

  const supportLines = storeInfo?.supportMessage?.split('\n') || [
    t('success.message3'),
    t('success.message4'),
    t('success.phone'),
    t('success.email'),
    t('success.hours')
  ];
  
  return (
    <div className="max-w-2xl mx-auto">
      <Card>
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 bg-green-100 dark:bg-green-900/20 rounded-full flex items-center justify-center mb-4">
            <CheckCircle className="w-10 h-10 text-green-600 dark:text-green-400" />
          </div>
          <CardTitle className="text-2xl">{t('success.title')}</CardTitle>
          <CardDescription className="text-base mt-2">
            {t('success.description')}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription className="space-y-2">
              <p><strong>{t('success.message1')}</strong></p>
              <p>{t('success.message2')}</p>
              <div className="mt-4 pt-4 border-t">
                {supportLines.map((line, index) => (
                  <p key={index} className={index === 0 ? 'font-semibold' : index === supportLines.length - 1 ? 'text-sm text-muted-foreground mt-2' : ''}>{line}</p>
                ))}
              </div>
            </AlertDescription>
          </Alert>

          {!isFromQr && (
            <Button
              onClick={() => window.location.reload()}
              variant="outline"
              className="w-full h-12"
            >
              {t('success.newRequest')}
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
