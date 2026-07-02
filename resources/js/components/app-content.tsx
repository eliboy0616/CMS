import * as React from "react";
import { SidebarInset } from "@/components/ui/sidebar";
import type { AppVariant } from "@/types";

// Import the image
import imissLogo from '@/../images/IMISS_Official Logo.png';

type Props = React.ComponentProps<"main"> & {
    variant?: AppVariant;
};

export function AppContent({
    variant = "sidebar",
    children,
    ...props
}: Props) {
    const content = (
        <main
            className="relative mx-auto flex h-full w-full flex-1 flex-col overflow-hidden"
            {...props}
        >
            {/* Watermark */}
            <div
                className="absolute inset-0 pointer-events-none bg-center bg-no-repeat opacity-[0.035]"
                style={{
                    backgroundImage: `url(${imissLogo})`,
                    backgroundSize: "750px",
                }}
            />

            {/* Page Content */}
            <div className="relative z-10 h-full">
                {children}
            </div>
        </main>
    );

    if (variant === "sidebar") {
        return <SidebarInset>{content}</SidebarInset>;
    }

    return content;
}