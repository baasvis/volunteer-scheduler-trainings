"use client";

import { PrinterIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

export const PrintButton = () => (
  <Button variant="outline" size="sm" onClick={() => window.print()}>
    <PrinterIcon />
    Print
  </Button>
);
