import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarRail,
} from '@/components/ui/sidebar';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import { NavFooter } from '@/components/nav-footer';
import { TeamSwitcher } from '@/components/team-switcher';
import { LayoutGrid, ClipboardList, PenLine } from 'lucide-react';
import { dashboard } from '@/routes';
import type { NavItem } from '@/types';

const mainNavItems: NavItem[] = [
    {
        title: 'Dashboard',
        href: dashboard(),
        icon: LayoutGrid,
    },
    {
        title: 'Job Order',
        href: '/joborder',
        icon: ClipboardList,
    },
    {
        title: 'E-signature Registration',
        href: '/e-sig',
        icon: PenLine,
    },
];

export function AppSidebar() {
    return (
        <Sidebar collapsible="icon" variant="inset" className="border-none shadow-none">
            <SidebarHeader>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={mainNavItems} />
            </SidebarContent>

            <SidebarFooter>
                <div className="p-2 text-sm text-left text-[#0b7d78] group-data-[collapsible=icon]:hidden">
                    Philippine Copyright &copy; 2018 Dr. Glory V. Baltazar
                </div>
                <div className="hidden p-2 text-[10px] text-center text-[#0b7d78] group-data-[collapsible=icon]:block font-semibold">
                    BGHMC 2026
                </div>
            </SidebarFooter>
            <SidebarRail />
        </Sidebar>
    );
}