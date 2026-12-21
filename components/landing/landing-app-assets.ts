import type { LandingApp } from "@/lib/landing";
import { asset } from "@/services/service";

const previewImageByAppId: Record<string, string> = {
  "ea418a19-6aa7-4f82-8b1f-9f4fca8cfdbd": asset("/finance-preview.png"),
  "fed1b25d-3812-418d-9442-97f9f15a8bbe": asset("/insurance-preview.png"),
  "69c7d03d-2152-437b-96eb-b0607de85d36": asset("/hr-preview.png"),
  "4d164154-6918-4fec-b658-e6de50fd597d": asset("/crm-preview.png"),
  "65f9c997-6ecc-49aa-b5dd-46749c4b5ce0": asset("/asset-management-preview.png"),
  "e5de8bd8-2996-4c15-94ae-8c18d19ba4e9": asset("/business-intelligence-preview.png"),
};

export function getLandingAppImage(
  app: Pick<LandingApp, "id" | "cardImageUrl">,
): string | null {
  return previewImageByAppId[app.id] ?? app.cardImageUrl ?? null;
}
