import CompetencyMaster from '@/components/hcm/CompetencyMaster';

export default function Page() {
  return <CompetencyMaster slug="sub-competency-data" title="Data Sub Kompetensi"
    parent={{ field: "sub_competency_code_id", label: "Kode sub kompetensi", source: "sub-competency-code" }}
    extra={{ field: "competency_data_id", label: "Kompetensi induk", source: "competency-data" }}
  />;
}
