import { useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Building, Plus, Printer, Trash2, Receipt, File, Download, Settings, Save, FileText } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import html2canvas from "html2canvas";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { Invoice } from "@shared/schema";

// Form schemas
const companyInfoSchema = z.object({
  name: z.string().min(1, "Company name is required"),
  address: z.string().min(1, "Address is required"),
  phone: z.string().min(1, "Phone number is required"),
  website: z.string().optional(),
  taxRate: z.number().min(0).max(100).default(13),
});

const itemSchema = z.object({
  name: z.string().min(1, "Item name is required"),
  quantity: z.number().min(1, "Quantity must be at least 1"),
  price: z.number().min(0.01, "Price must be greater than 0"),
});

type CompanyInfo = z.infer<typeof companyInfoSchema>;
type InvoiceItem = z.infer<typeof itemSchema> & {
  id: string;
  lineTotal: number;
};

export default function InvoiceGenerator() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [invoiceDate, setInvoiceDate] = useState<string>("");
  const [invoiceNumber, setInvoiceNumber] = useState<string>("");
  const [paperSize, setPaperSize] = useState<string>("80mm");
  const [showPrintDialog, setShowPrintDialog] = useState<boolean>(false);
  const [showPDFDialog, setShowPDFDialog] = useState<boolean>(false);
  const [savedInvoiceId, setSavedInvoiceId] = useState<number | null>(null);
  const invoiceRef = useRef<HTMLDivElement>(null);

  // Dummy customer data for now, will be replaced with actual form later
  const customer = {
    name: "John Doe",
    address: "123 Main St, Anytown, USA",
    phone: "555-123-4567",
  };

  // Generate invoice number automatically
  const { data: generatedInvoiceNumber } = useQuery({
    queryKey: ['/api/generate-invoice-number'],
    enabled: !invoiceNumber,
  });

  // Save invoice mutation
  const saveInvoiceMutation = useMutation({
    mutationFn: async (invoiceData: any) => {
      return apiRequest('/api/invoices', {
        method: 'POST',
        body: JSON.stringify(invoiceData),
      });
    },
    onSuccess: (savedInvoice) => {
      setSavedInvoiceId(savedInvoice.id);
      toast({
        title: "Invoice Saved",
        description: `Invoice ${savedInvoice.invoiceNumber} has been saved to database.`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/invoices'] });
    },
    onError: (error) => {
      console.error('Error saving invoice:', error);
      toast({
        title: "Error",
        description: "Failed to save invoice to database.",
        variant: "destructive",
      });
    },
  });

  // Company info form
  const companyForm = useForm<CompanyInfo>({
    resolver: zodResolver(companyInfoSchema),
    defaultValues: {
      name: "Jaberco®",
      address: "2480 Cawthra Rd #16, Mississauga, ON",
      phone: "+1 (905) 555-0123",
      website: "www.jaberco.ca",
      taxRate: 13,
    },
  });

  // Item entry form
  const itemForm = useForm<z.infer<typeof itemSchema>>({
    resolver: zodResolver(itemSchema),
    defaultValues: {
      name: "",
      quantity: 1,
      price: 0,
    },
  });

  const companyInfo = companyForm.watch();
  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
  const tax = subtotal * (companyInfo.taxRate / 100);
  const total = subtotal + tax;

  // Set invoice number automatically when generated
  useEffect(() => {
    if (generatedInvoiceNumber?.invoiceNumber && !invoiceNumber) {
      setInvoiceNumber(generatedInvoiceNumber.invoiceNumber);
    }
  }, [generatedInvoiceNumber, invoiceNumber]);

  // Set current date on component mount with Toronto timezone
  useEffect(() => {
    if (!invoiceDate) {
      const today = new Date();
      const torontoDate = new Date(today.toLocaleString("en-US", {timeZone: "America/Toronto"}));
      setInvoiceDate(torontoDate.toISOString().split('T')[0]);
    }
  }, [invoiceDate]);

  const addItem = (data: z.infer<typeof itemSchema>) => {
    const lineTotal = data.quantity * data.price;
    const newItem: InvoiceItem = {
      ...data,
      id: Date.now().toString(),
      lineTotal,
    };

    setItems(prev => [...prev, newItem]);
    itemForm.reset();

    toast({
      title: "Item added",
      description: `${data.name} has been added to the invoice.`,
    });
  };

  const clearInvoice = () => {
    if (items.length === 0) return;

    setItems([]);
    setSavedInvoiceId(null);
    toast({
      title: "Invoice cleared",
      description: "All items have been removed from the invoice.",
    });
  };

  const saveInvoice = async () => {
    if (items.length === 0) {
      toast({
        title: "Error",
        description: "Please add at least one item to the invoice.",
        variant: "destructive",
      });
      return;
    }

    const invoiceData = {
      invoiceNumber: invoiceNumber || `INV-${Date.now()}`,
      companyName: companyInfo.name,
      companyAddress: companyInfo.address,
      companyPhone: companyInfo.phone,
      companyTax: "", // Add tax info if needed
      customerName: customer.name,
      customerAddress: customer.address,
      customerPhone: customer.phone,
      invoiceDate: new Date().toISOString().split('T')[0],
      items: items.map(item => ({
        description: item.name,
        quantity: item.quantity,
        price: item.price,
        total: item.lineTotal
      })),
      subtotal: subtotal.toString(),
      taxRate: companyInfo.taxRate.toString(),
      taxAmount: tax.toString(),
      total: total.toString(),
    };

    saveInvoiceMutation.mutate(invoiceData);
  };

  const printInvoice = () => {
    if (items.length === 0) {
      toast({
        title: "Cannot print",
        description: "Please add at least one item before printing.",
        variant: "destructive",
      });
      return;
    }

    setShowPrintDialog(true);
  };

  const handlePrint = () => {
    if (!invoiceRef.current) return;

    // Create a new window for printing
    const printWindow = window.open('', '_blank', 'width=400,height=600');
    if (!printWindow) return;

    // Get the invoice HTML content
    const invoiceContent = invoiceRef.current.innerHTML;

    // Determine the CSS class based on paper size
    let sizeClass = 'thermal-receipt';
    let pageWidth = '80mm';
    let fontSize = '11px';

    if (paperSize === "58mm") {
      sizeClass = 'thermal-58mm';
      pageWidth = '58mm';
      fontSize = '8px';
    } else if (paperSize === "a4") {
      sizeClass = 'a4-receipt';
      pageWidth = '210mm';
      fontSize = '14px';
    }

    // Create print HTML with clean styling
    const printHTML = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Invoice</title>
        <style>
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          body {
            font-family: 'Courier New', monospace;
            font-size: ${fontSize};
            line-height: 1.2;
            background: white;
            color: black;
            width: ${pageWidth};
            margin: 0 auto;
            padding: 4px;
          }
          @media print {
            @page {
              margin: 0;
              size: ${pageWidth} auto;
            }
            body {
              margin: 0;
              padding: 2px;
            }
          }
          .text-center { text-align: center; }
          .text-right { text-align: right; }
          .font-bold { font-weight: bold; }
          .border-b { border-bottom: 1px solid #000; }
          .border-t { border-top: 1px solid #000; }
          .mb-1 { margin-bottom: 2px; }
          .mb-2 { margin-bottom: 4px; }
          .mb-3 { margin-bottom: 6px; }
          .mb-4 { margin-bottom: 8px; }
          .mt-1 { margin-top: 2px; }
          .mt-3 { margin-top: 6px; }
          .mt-4 { margin-top: 8px; }
          .pb-1 { padding-bottom: 2px; }
          .pb-2 { padding-bottom: 4px; }
          .pb-3 { padding-bottom: 6px; }
          .pt-2 { padding-top: 4px; }
          .pt-3 { padding-top: 6px; }
          .flex { display: flex; }
          .justify-between { justify-content: space-between; }
          .space-y-1 > * + * { margin-top: 2px; }
          .text-xs { font-size: ${paperSize === '58mm' ? '6px' : paperSize === 'a4' ? '12px' : '9px'}; }
          .text-sm { font-size: ${paperSize === '58mm' ? '7px' : paperSize === 'a4' ? '13px' : '10px'}; }
          .text-lg { font-size: ${paperSize === '58mm' ? '9px' : paperSize === 'a4' ? '16px' : '12px'}; }
          .w-1\/2 { width: 50%; }
          .w-1\\/6 { width: 16.666667%; }
          .pr-1 { padding-right: 2px; }
          .break-words { word-wrap: break-word; }
        </style>
      </head>
      <body>
        ${invoiceContent}
        <script>
          window.onload = function() {
            window.print();
            window.onafterprint = function() {
              window.close();
            };
          };
        </script>
      </body>
      </html>
    `;

    // Write the HTML to the new window
    printWindow.document.write(printHTML);
    printWindow.document.close();

    setShowPrintDialog(false);

    toast({
      title: "Printing Invoice",
      description: "Print window has been opened with clean invoice layout.",
    });
  };

  const downloadPDF = () => {
    if (items.length === 0) {
      toast({
        title: "Cannot save PDF",
        description: "Please add at least one item before saving as PDF.",
        variant: "destructive",
      });
      return;
    }

    setShowPDFDialog(true);
  };

  const handlePDFDownload = async () => {
    if (!invoiceRef.current) return;

    toast({
      title: "Generating PDF",
      description: "Please wait while we create your PDF...",
    });

    // Apply the selected paper size temporarily
    const originalClassName = invoiceRef.current.className;
    invoiceRef.current.className = invoiceRef.current.className.replace(/thermal-receipt|a4-receipt|thermal-58mm/, '');

    if (paperSize === "58mm") {
      invoiceRef.current.classList.add("thermal-58mm");
    } else if (paperSize === "a4") {
      invoiceRef.current.classList.add("a4-receipt");
    } else {
      invoiceRef.current.classList.add("thermal-receipt");
    }

    try {
      // Determine canvas width based on paper size
      let canvasWidth = 302; // 80mm default
      if (paperSize === "58mm") {
        canvasWidth = 220; // 58mm in pixels at 96dpi
      } else if (paperSize === "a4") {
        canvasWidth = 794; // A4 width in pixels at 96dpi
      }

      // Create canvas from the invoice element
      const canvas = await html2canvas(invoiceRef.current, {
        scale: 3,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
        width: canvasWidth,
        height: invoiceRef.current.scrollHeight,
      });

      // Convert canvas to blob
      canvas.toBlob(async (blob) => {
        if (!blob) return;

        // Create a link to download
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);

        link.href = url;
        link.download = `invoice-${invoiceNumber}-${paperSize}-${invoiceDate.split(' ')[0]}.png`;

        // Trigger download
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        // Clean up
        URL.revokeObjectURL(url);

        toast({
          title: "Invoice Downloaded",
          description: `Invoice has been saved as ${paperSize} format.`,
        });
      }, 'image/png', 1.0);

    } catch (error) {
      console.error('Error generating PDF:', error);
      toast({
        title: "Error",
        description: "Failed to generate PDF. Please try again.",
        variant: "destructive",
      });
    } finally {
      // Restore original className
      invoiceRef.current.className = originalClassName;
      setShowPDFDialog(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      {/* Header */}
      <div className="text-center mb-8 no-print">
        <h1 className="text-4xl font-bold text-gray-800 mb-2 flex items-center justify-center">
          <File className="mr-3 text-primary h-10 w-10" />
          Invoice Generator
        </h1>
        <p className="text-gray-600 text-lg">Create professional invoices with automatic tax calculation</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

        {/* Left Column - Invoice Form */}
        <div className="space-y-6 no-print">

          {/* Company Information */}
          <Card className="border-gray-200">
            <CardContent className="p-6">
              <h2 className="text-2xl font-semibold text-gray-800 mb-4 flex items-center">
                <Building className="mr-2 text-primary h-6 w-6" />
                Company Information
              </h2>
              <Form {...companyForm}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={companyForm.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Company Name</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Enter company name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={companyForm.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Phone Number</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Enter phone number" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="md:col-span-2">
                    <FormField
                      control={companyForm.control}
                      name="address"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Address</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="Enter company address" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={companyForm.control}
                    name="website"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Website (Optional)</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="www.example.com" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={companyForm.control}
                    name="taxRate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Tax Rate (%)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.01"
                            min="0"
                            max="100"
                            {...field}
                            value={field.value || ""}
                            onChange={(e) => {
                              const value = e.target.value;
                              field.onChange(value === "" ? 0 : parseFloat(value) || 0);
                            }}
                            placeholder="13.00"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </Form>
            </CardContent>
          </Card>

          {/* Item Entry Form */}
          <Card className="border-gray-200">
            <CardContent className="p-6">
              <h2 className="text-2xl font-semibold text-gray-800 mb-4 flex items-center">
                <Plus className="mr-2 text-primary h-6 w-6" />
                Add Items
              </h2>
              <Form {...itemForm}>
                <form onSubmit={itemForm.handleSubmit(addItem)} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="md:col-span-2">
                      <FormField
                        control={itemForm.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Item Name</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="Enter item name" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <FormField
                      control={itemForm.control}
                      name="quantity"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Quantity</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min="1"
                              {...field}
                              value={field.value || ""}
                              onChange={(e) => {
                                const value = e.target.value;
                                field.onChange(value === "" ? 1 : parseInt(value) || 1);
                              }}
                              placeholder="1"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={itemForm.control}
                      name="price"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Unit Price (CAD)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              step="0.01"
                              min="0"
                              {...field}
                              value={field.value || ""}
                              onChange={(e) => {
                                const value = e.target.value;
                                field.onChange(value === "" ? 0 : parseFloat(value) || 0);
                              }}
                              placeholder="0.00"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <Button type="submit" className="w-full bg-primary hover:bg-blue-700">
                    <Plus className="mr-2 h-4 w-4" />
                    Add Item to Invoice
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>

          {/* Invoice Actions */}
          <Card className="border-gray-200">
            <CardContent className="p-6">
              <h2 className="text-2xl font-semibold text-gray-800 mb-4 flex items-center">
                <Receipt className="mr-2 text-primary h-6 w-6" />
                Invoice Actions
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Button
                  onClick={saveInvoice}
                  disabled={saveInvoiceMutation.isPending}
                  className="bg-green-600 hover:bg-green-700 text-lg py-3"
                  size="lg"
                >
                  <Save className="mr-2 h-5 w-5" />
                  {savedInvoiceId ? "Update" : "Save"} Invoice
                </Button>
                <Button
                  onClick={printInvoice}
                  className="bg-success hover:bg-green-600 text-lg py-3"
                  size="lg"
                >
                  <Printer className="mr-2 h-5 w-5" />
                  Print Invoice
                </Button>
                <Button
                  onClick={downloadPDF}
                  className="bg-blue-600 hover:bg-blue-700 text-lg py-3"
                  size="lg"
                >
                  <Download className="mr-2 h-5 w-5" />
                  Save as PDF
                </Button>
                <Button onClick={clearInvoice} variant="destructive" size="lg" className="text-lg py-3">
                  <Trash2 className="mr-2 h-5 w-5" />
                  Clear All
                </Button>
              </div>
              <div className="mt-4 text-sm text-gray-600 text-center">
                <p>Tip: Add items first, then use Print or Save as PDF options</p>
              </div>

              {/* Print Dialog */}
              <Dialog open={showPrintDialog} onOpenChange={setShowPrintDialog}>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle>Choose Paper Size for Printing</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <RadioGroup value={paperSize} onValueChange={setPaperSize}>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="58mm" id="print-58mm" />
                        <Label htmlFor="print-58mm" className="text-sm">
                          58mm - Thermal Receipt (5.8cm wide)
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="80mm" id="print-80mm" />
                        <Label htmlFor="print-80mm" className="text-sm">
                          80mm - Standard Receipt (8cm wide)
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="a4" id="print-a4" />
                        <Label htmlFor="print-a4" className="text-sm">
                          A4 - Standard Paper (21cm wide)
                        </Label>
                      </div>
                    </RadioGroup>
                    <div className="flex justify-end space-x-2 pt-4">
                      <Button variant="outline" onClick={() => setShowPrintDialog(false)}>
                        Cancel
                      </Button>
                      <Button onClick={handlePrint} className="bg-success hover:bg-green-600">
                        <Printer className="mr-2 h-4 w-4" />
                        Print
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>

              {/* PDF Dialog */}
              <Dialog open={showPDFDialog} onOpenChange={setShowPDFDialog}>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle>Choose Paper Size for PDF</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <RadioGroup value={paperSize} onValueChange={setPaperSize}>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="58mm" id="pdf-58mm" />
                        <Label htmlFor="pdf-58mm" className="text-sm">
                          58mm - Thermal Receipt (5.8cm wide)
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="80mm" id="pdf-80mm" />
                        <Label htmlFor="pdf-80mm" className="text-sm">
                          80mm - Standard Receipt (8cm wide)
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="a4" id="pdf-a4" />
                        <Label htmlFor="pdf-a4" className="text-sm">
                          A4 - Standard Paper (21cm wide)
                        </Label>
                      </div>
                    </RadioGroup>
                    <div className="flex justify-end space-x-2 pt-4">
                      <Button variant="outline" onClick={() => setShowPDFDialog(false)}>
                        Cancel
                      </Button>
                      <Button onClick={handlePDFDownload} className="bg-blue-600 hover:bg-blue-700">
                        <Download className="mr-2 h-4 w-4" />
                        Save PDF
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Invoice Preview */}
        <div ref={invoiceRef} className="bg-white rounded-xl shadow-lg border border-gray-200 invoice-container thermal-receipt">
          <div className="p-4">

            {/* Invoice Header */}
            <div className="text-center mb-4 border-b border-gray-400 pb-3">
              <h1 className="text-lg font-bold text-gray-800 mb-1">{companyInfo.name}</h1>
              <p className="text-xs text-gray-600 mb-0.5">{companyInfo.address}</p>
              <p className="text-xs text-gray-600 mb-0.5">Tel: {companyInfo.phone}</p>
              {companyInfo.website && (
                <p className="text-xs text-gray-600">Visit us: {companyInfo.website}</p>
              )}
            </div>

            {/* Invoice Meta Information */}
            <div className="mb-3 text-xs border-b border-gray-300 pb-2">
              <div className="flex justify-between">
                <div className="text-sm text-gray-600">
                  <strong>Date:</strong> {invoiceDate ? new Date(invoiceDate).toLocaleDateString('en-US', {timeZone: 'America/Toronto'}) : new Date().toLocaleDateString('en-US', {timeZone: 'America/Toronto'})}
                </div>
              </div>
              <div className="flex justify-between">
                <span>Invoice #: {invoiceNumber}</span>
              </div>
            </div>

            {/* Items Table */}
            <div className="mb-4">
              {items.length > 0 ? (
                <div className="text-xs">
                  <div className="border-b border-gray-400 pb-1 mb-2">
                    <div className="flex justify-between font-bold">
                      <span className="w-1/2">Item</span>
                      <span className="w-1/6 text-center">Qty</span>
                      <span className="w-1/6 text-right">Price</span>
                      <span className="w-1/6 text-right">Total</span>
                    </div>
                  </div>
                  <div className="space-y-1">
                    {items.map((item) => (
                      <div key={item.id} className="border-b border-gray-200 pb-1">
                        <div className="flex justify-between items-center">
                          <span className="w-1/2 text-gray-800 text-xs break-words pr-1">{item.name}</span>
                          <span className="w-1/6 text-center text-gray-600">{item.quantity}</span>
                          <span className="w-1/6 text-right text-gray-600">${item.price.toFixed(2)}</span>
                          <span className="w-1/6 text-right font-medium text-gray-800">${item.lineTotal.toFixed(2)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-center py-6 text-gray-500">
                  <Receipt className="mx-auto h-8 w-8 mb-2 text-gray-300" />
                  <p className="text-xs">No items added yet</p>
                  <p className="text-xs">Add items using the form</p>
                </div>
              )}
            </div>

            {/* Invoice Totals */}
            <div className="border-t border-gray-400 pt-2 mt-3">
              <div className="space-y-1 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-gray-700 font-medium">Subtotal</span>
                  <span className="text-gray-800 font-medium">${subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-700 font-medium">Tax ({companyInfo.taxRate}%)</span>
                  <span className="text-gray-800 font-medium">${tax.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-t border-gray-300 mt-1">
                  <span className="text-sm font-bold text-gray-800">Total</span>
                  <span className="text-sm font-bold text-gray-800">${total.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Thank You Message */}
            <div className="text-center mt-4 pt-3 border-t border-gray-300">
              <p className="text-gray-700 font-medium text-xs">Thank you for shopping with us!</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}