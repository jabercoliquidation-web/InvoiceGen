import { useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Building, Plus, Printer, Trash2, Receipt, File, Download } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import html2canvas from "html2canvas";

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
  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [invoiceDate, setInvoiceDate] = useState<string>("");
  const [invoiceNumber, setInvoiceNumber] = useState<string>("");
  const invoiceRef = useRef<HTMLDivElement>(null);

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

  // Initialize invoice details
  useEffect(() => {
    const now = new Date();
    const formattedDate = now.toISOString().slice(0, 16).replace('T', ' ');
    const invoiceNum = 'INV-' + Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    
    setInvoiceDate(formattedDate);
    setInvoiceNumber(invoiceNum);
  }, []);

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
    toast({
      title: "Invoice cleared",
      description: "All items have been removed from the invoice.",
    });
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
    
    // Give a moment for the UI to update before printing
    setTimeout(() => {
      window.print();
    }, 100);
    
    toast({
      title: "Printing Invoice",
      description: "Print dialog has been opened. Please select your printer.",
    });
  };

  const downloadPDF = async () => {
    if (items.length === 0) {
      toast({
        title: "Cannot save PDF",
        description: "Please add at least one item before saving as PDF.",
        variant: "destructive",
      });
      return;
    }

    if (!invoiceRef.current) return;

    toast({
      title: "Generating PDF",
      description: "Please wait while we create your PDF...",
    });

    try {
      // Create canvas from the invoice element
      const canvas = await html2canvas(invoiceRef.current, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
        width: invoiceRef.current.scrollWidth,
        height: invoiceRef.current.scrollHeight,
      });

      // Convert canvas to blob
      canvas.toBlob(async (blob) => {
        if (!blob) return;

        // Create a link to download as PDF
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        
        link.href = url;
        link.download = `invoice-${invoiceNumber}-${invoiceDate.split(' ')[0]}.png`;
        
        // Trigger download
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        // Clean up
        URL.revokeObjectURL(url);

        toast({
          title: "Invoice Downloaded",
          description: "Invoice has been saved as an image file to your downloads.",
        });
      }, 'image/png', 1.0);
      
    } catch (error) {
      console.error('Error generating PDF:', error);
      toast({
        title: "Error",
        description: "Failed to generate PDF. Please try again.",
        variant: "destructive",
      });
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
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Invoice Preview */}
        <div ref={invoiceRef} className="bg-white rounded-xl shadow-lg border border-gray-200 invoice-container">
          <div className="p-8">
            
            {/* Invoice Header */}
            <div className="text-center mb-8 border-b border-gray-200 pb-6">
              <h1 className="text-3xl font-bold text-gray-800 mb-2">{companyInfo.name}</h1>
              <p className="text-gray-600 mb-1">{companyInfo.address}</p>
              <p className="text-gray-600 mb-1">Tel: {companyInfo.phone}</p>
              {companyInfo.website && (
                <p className="text-gray-600">Visit us: {companyInfo.website}</p>
              )}
            </div>

            {/* Invoice Meta Information */}
            <div className="flex justify-between items-center mb-6 text-sm">
              <div>
                <p className="text-gray-600">Date: <span className="font-medium text-gray-800">{invoiceDate}</span></p>
              </div>
              <div>
                <p className="text-gray-600">Invoice #: <span className="font-medium text-gray-800">{invoiceNumber}</span></p>
              </div>
            </div>

            {/* Items Table */}
            <div className="mb-8">
              {items.length > 0 ? (
                <table className="w-full">
                  <thead>
                    <tr className="border-b-2 border-gray-300">
                      <th className="text-left py-3 text-gray-700 font-semibold">Item</th>
                      <th className="text-right py-3 text-gray-700 font-semibold w-20">Qty</th>
                      <th className="text-right py-3 text-gray-700 font-semibold w-24">Price</th>
                      <th className="text-right py-3 text-gray-700 font-semibold w-24">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => (
                      <tr key={item.id} className="border-b border-gray-200">
                        <td className="py-3 text-gray-800">{item.name}</td>
                        <td className="py-3 text-right text-gray-600">{item.quantity}</td>
                        <td className="py-3 text-right text-gray-600">${item.price.toFixed(2)}</td>
                        <td className="py-3 text-right font-medium text-gray-800">${item.lineTotal.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="text-center py-12 text-gray-500">
                  <Receipt className="mx-auto h-16 w-16 mb-4 text-gray-300" />
                  <p className="text-lg">No items added yet</p>
                  <p className="text-sm">Add items using the form on the left</p>
                </div>
              )}
            </div>

            {/* Invoice Totals */}
            <div className="border-t-2 border-gray-300 pt-4">
              <div className="flex justify-end">
                <div className="w-64 space-y-2">
                  <div className="flex justify-between items-center py-2">
                    <span className="text-gray-700 font-medium">Subtotal</span>
                    <span className="text-gray-800 font-medium">${subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span className="text-gray-700 font-medium">Tax ({companyInfo.taxRate}%)</span>
                    <span className="text-gray-800 font-medium">${tax.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center py-3 border-t border-gray-300">
                    <span className="text-xl font-bold text-gray-800">Total</span>
                    <span className="text-xl font-bold text-gray-800">${total.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Thank You Message */}
            <div className="text-center mt-8 pt-6 border-t border-gray-200">
              <p className="text-gray-700 font-medium text-lg">Thank you for shopping with us!</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
