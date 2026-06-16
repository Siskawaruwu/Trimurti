export const formatCurrency = (value: number) =>
  `Rp ${value.toLocaleString("id-ID")}`;

export const formatDate = (value: string) =>
  new Date(value).toLocaleDateString("id-ID");

export const truncateText = (value: string, maxLength: number) => {
  if (value.length <= maxLength) {
    return value;
  }

  return `${value.slice(0, maxLength)}...`;
};
