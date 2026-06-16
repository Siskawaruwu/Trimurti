import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
} from "@mui/material";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  content: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  open,
  title,
  content,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onCancel}
      sx={{
        "& .MuiDialog-paper": {
          borderRadius: 3,
          padding: 1,
          minWidth: 350,
          boxShadow:
            "0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)",
        },
      }}
    >
      <DialogTitle sx={{ fontWeight: 800, fontSize: "1.25rem", pb: 1 }}>
        {title}
      </DialogTitle>
      <DialogContent>
        <Typography color="textSecondary">{content}</Typography>
      </DialogContent>
      <DialogActions sx={{ padding: "16px 24px" }}>
        <Button
          onClick={onCancel}
          color="inherit"
          sx={{ fontWeight: 600, color: "text.secondary" }}
        >
          Batal
        </Button>
        <Button
          onClick={onConfirm}
          color="error"
          variant="contained"
          disableElevation
          sx={{ fontWeight: 600, px: 3, borderRadius: 2 }}
        >
          Hapus
        </Button>
      </DialogActions>
    </Dialog>
  );
}
