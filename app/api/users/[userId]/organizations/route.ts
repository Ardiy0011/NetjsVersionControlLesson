import { NextRequest, NextResponse } from "next/server";

// Sample organizations data - in a real app, you would fetch this from a database
const mockOrganizations = [
  {
    id: "org-1",
    name: "SIBA Global Security",
    description: "Global security and intelligence operations",
    logoUrl: "/orgs/siba-global.png",
    address: "123 Main Street, New York, NY 10001",
    contactEmail: "contact@sibaglobal.com",
    contactPhone: "+1 (555) 123-4567",
    websiteUrl: "https://sibaglobal.com",
    industry: "Security & Intelligence",
    size: 1200,
    active: true,
  },
  {
    id: "org-2",
    name: "SIBA Defense Solutions",
    description: "Defense technology and solutions provider",
    logoUrl: "/orgs/siba-defense.png",
    address: "456 Park Avenue, Washington, DC 20001",
    contactEmail: "info@sibadefense.com",
    contactPhone: "+1 (555) 987-6543",
    websiteUrl: "https://sibadefense.com",
    industry: "Defense & Military",
    size: 850,
    active: true,
  },
  {
    id: "org-3",
    name: "SIBA Tactical Training",
    description: "Tactical training and certification programs",
    logoUrl: "/orgs/siba-tactical.png",
    address: "789 Field Drive, Austin, TX 78701",
    contactEmail: "training@sibatactical.com",
    contactPhone: "+1 (555) 456-7890",
    websiteUrl: "https://sibatactical.com",
    industry: "Training & Education",
    size: 125,
    active: true,
  }
];

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  // In a real application, you would use the userId to fetch the organizations
  // associated with that user from a database. (Awaited only to satisfy the
  // route contract — this demo route returns fixed data.)
  await params;

  // Simulate delay to show loading state
  await new Promise(resolve => setTimeout(resolve, 800));
  
  // Return mock data for demo purposes
  return NextResponse.json(mockOrganizations);
}
