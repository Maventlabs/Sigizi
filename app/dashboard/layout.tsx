import {DashboardShell} from '@/components/dashboard-shell'
import {MqttProvider} from '@/components/mqtt-provider'
import {AuthGuard} from '@/components/auth-guard'
export default function DashboardLayout({children}:{children:React.ReactNode}){return <AuthGuard><MqttProvider><DashboardShell>{children}</DashboardShell></MqttProvider></AuthGuard>}
