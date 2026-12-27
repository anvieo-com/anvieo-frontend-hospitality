import CompetencyMaster from '@/components/hcm/CompetencyMaster';

export default function Page() {
  return <CompetencyMaster slug="sub-competency-weight-scheme" title="Bobot Sub Kompetensi"
    parent={{ field: "scheme_id", label: "Skema sub kompetensi", source: "sub-competency-scheme" }}
    item={{ field: "sub_competency_data_id", label: "Sub kompetensi", source: "sub-competency-data" }}
  />;
}
