import React from 'react';

export interface ApplicationStatusCardItem {
  id: string;
  countryId?: string;
  university: string;
  programme: string;
  status: 'changed' | 'verified' | 'progress';
  label?: string;
  /** Official page, opened in a new tab */
  href?: string;
}

export interface ApplicationStatusCardProps {
  title: string;
  note?: string;
  items: ApplicationStatusCardItem[];
}

export default function ApplicationStatusCard(props: ApplicationStatusCardProps): React.JSX.Element;
