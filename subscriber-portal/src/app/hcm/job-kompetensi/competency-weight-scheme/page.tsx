import CompetencyMaster from '@/components/hcm/CompetencyMaster';

export default function Page() {
  return <CompetencyMaster slug="competency-weight-scheme" title="Bobot Kompetensi"
    parent={{ field: "scheme_id", label: "Skema kompetensi", source: "competency-scheme" }}
    item={{ field: "competency_data_id", label: "Kompetensi", source: "competency-data" }}
  />;
}
