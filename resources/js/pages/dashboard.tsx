import { Head } from "@inertiajs/react";
import { Wrench } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export default function Dashboard() {
    return (
        <>
            <Head title="Dashboard" />

            <div className="flex min-h-[80vh] items-center justify-center bg-slate-50 px-6">
                <Card className="w-full max-w-3xl rounded-3xl border-slate-200 shadow-lg">
                    <CardContent className="flex flex-col items-center py-20 text-center">
                        <div className="mb-8 rounded-full bg-[#0e718a]/10 p-6">
                            <Wrench className="h-20 w-20 text-[#0e718a]" />
                        </div>

                        <h1 className="text-4xl font-bold text-slate-800">
                            Under System Development
                        </h1>

                        <p className="mt-5 max-w-xl text-lg text-slate-500">
                            We're currently building and improving the Dashboard
                            module to provide a better experience. Please check
                            back soon.
                        </p>
                    </CardContent>
                </Card>
            </div>
        </>
    );
}