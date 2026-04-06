import './globals.css';
import { UserProvider } from '@/components/UserContext';
import Navbar from '@/components/Navbar';

export const metadata = { title: 'OnlyStacks', description: 'Channel-based programming Q&A' };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <UserProvider>
          <Navbar />
          <main>{children}</main>
        </UserProvider>
      </body>
    </html>
  );
}
