import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { FileText, Plus } from "lucide-react";
import InvoiceGenerator from "@/pages/invoice-generator";
import InvoicesList from "@/pages/invoices-list";
import NotFound from "@/pages/not-found";

function Navigation() {
  const [location, setLocation] = useLocation();
  
  return (
    <nav className="bg-white shadow-sm border-b">
      <div className="max-w-7xl mx-auto px-6 py-4">
        <div className="flex justify-between items-center">
          <div className="flex items-center space-x-4">
            <h1 className="text-xl font-bold text-gray-900">Invoice Generator</h1>
          </div>
          <div className="flex space-x-2">
            <Button
              variant={location === "/" ? "default" : "outline"}
              onClick={() => setLocation("/")}
              className="flex items-center"
            >
              <Plus className="mr-2 h-4 w-4" />
              Create Invoice
            </Button>
            <Button
              variant={location === "/invoices" ? "default" : "outline"}
              onClick={() => setLocation("/invoices")}
              className="flex items-center"
            >
              <FileText className="mr-2 h-4 w-4" />
              View Invoices
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={InvoiceGenerator} />
      <Route path="/invoices" component={InvoicesList} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <div className="min-h-screen bg-gray-50">
          <Navigation />
          <Router />
        </div>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
