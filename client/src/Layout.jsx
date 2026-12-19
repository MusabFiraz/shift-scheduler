import { AppBar, Button, Container, Toolbar, Typography } from '@mui/material';
import { useAuth } from './AuthContext';

// The top bar and page width shared by every logged-in page
function Layout({ children }) {
  const { user, logout } = useAuth();

  return (
    <>
      <AppBar position="static" elevation={0}>
        <Toolbar>
          <Typography variant="h6" component="div" noWrap sx={{ flexGrow: 1 }}>
            {user.business_name}
          </Typography>
          <Button color="inherit" onClick={logout}>Log out</Button>
        </Toolbar>
      </AppBar>
      <Container maxWidth="sm" sx={{ py: 3 }}>
        {children}
      </Container>
    </>
  );
}

export default Layout;