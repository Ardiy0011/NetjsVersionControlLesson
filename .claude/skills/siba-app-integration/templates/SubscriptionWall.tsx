import { Box, Button, Typography } from "@mui/material";
import { Lock } from "react-feather";

/**
 * Wall shown when a route's module is not covered by the organization's
 * subscription plan (entitlements) — DISTINCT from the role-based access-denied
 * screen: this is "your organization hasn't paid for it", not "you personally
 * may not use it".
 *
 * Showing the wrong one sends the customer to the wrong person: this one points
 * at their administrator and the portal; the access-denied one points at
 * whoever manages roles inside this app.
 */
export default function SubscriptionWall({ moduleName }: { moduleName?: string }) {
  return (
    <Box
      sx={{
        minHeight: "70vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        padding: "40px 24px",
      }}
    >
      <Box
        sx={{
          width: 88,
          height: 88,
          borderRadius: "50%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "rgba(2, 155, 250, 0.12)",
          marginBottom: "24px",
        }}
      >
        <Lock size={40} color="#029bfa" />
      </Box>
      <Typography variant="h5" sx={{ fontWeight: 600, marginBottom: "12px" }}>
        {moduleName ? `${moduleName} is not in your plan` : "This module is not in your plan"}
      </Typography>
      <Typography variant="body1" sx={{ maxWidth: 480, opacity: 0.75, marginBottom: "24px" }}>
        Your organization&apos;s current subscription does not include{" "}
        {moduleName ? `the ${moduleName} module` : "this module"}. Contact your organization
        administrator to upgrade the plan in the SibaSaaS portal.
      </Typography>
      <Button variant="outlined" onClick={() => window.history.back()}>
        Go Back
      </Button>
    </Box>
  );
}
