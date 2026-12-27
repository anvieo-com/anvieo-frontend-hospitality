import CompetencyMaster from '@/components/hcm/CompetencyMaster';

export default function Page() {
  return <CompetencyMaster slug="job-competency-weight-scheme" title="Bobot Kompetensi Jabatan"
    parent={{ field: "job_scheme_id", label: "Skema jabatan", source: "job-competency-scheme" }}
    item={{ field: "competency_data_id", label: "Kompetensi", source: "competency-data" }}
  />;
}
