import { Navigate } from "react-router-dom";

// This page has been deprecated. Redirect to the unified MyMarketplace page.
export default function MarketplaceOnly() {
  return <Navigate to="/admin/marketplace" replace />;
}
