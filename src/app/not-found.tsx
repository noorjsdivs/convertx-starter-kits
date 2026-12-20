import { Compass } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/common/empty-state";
import { PageContainer } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <PageContainer>
      <EmptyState
        icon={Compass}
        title="Page not found"
        description="This page does not exist in ConvertX."
        action={
          <Button asChild variant="outline" size="sm">
            <Link href="/">Back to Overview</Link>
          </Button>
        }
      />
    </PageContainer>
  );
}
