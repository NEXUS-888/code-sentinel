import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FolderOpen, Search, GitBranch, Clock } from 'lucide-react';
import { api } from '@/services/api';
import { Project } from '@/types';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/common/DataTable';
import { LanguageBadges } from '@/components/common/LanguageBadges';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { format } from 'date-fns';

export default function Projects() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    async function loadProjects() {
      try {
        const data = await api.getProjects();
        setProjects(data);
      } finally {
        setIsLoading(false);
      }
    }
    loadProjects();
  }, []);

  const filteredProjects = projects.filter(p =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const columns = [
    {
      key: 'name',
      header: 'Project Name',
      render: (item: Project) => (
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-primary/10 p-2">
            <FolderOpen className="h-4 w-4 text-primary" />
          </div>
          <span className="font-medium text-foreground">{item.name}</span>
        </div>
      ),
    },
    {
      key: 'uploaded_at',
      header: 'Uploaded',
      render: (item: Project) => (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Clock className="h-4 w-4" />
          {format(new Date(item.uploaded_at), 'MMM d, yyyy HH:mm')}
        </div>
      ),
    },
    {
      key: 'languages',
      header: 'Languages',
      render: (item: Project) => <LanguageBadges languages={item.languages} />,
    },
    {
      key: 'file_count',
      header: 'Files',
      render: (item: Project) => (
        <span className="font-mono text-sm">{item.file_count}</span>
      ),
    },
    {
      key: 'has_git_telemetry',
      header: 'Git Telemetry',
      render: (item: Project) => (
        <Badge variant={item.has_git_telemetry ? 'success' : 'secondary'}>
          <GitBranch className="mr-1 h-3 w-3" />
          {item.has_git_telemetry ? 'Available' : 'Not Available'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: '',
      render: (item: Project) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/project/${item.id}`);
          }}
        >
          View Details
        </Button>
      ),
      className: 'text-right',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Projects"
        description="All uploaded hackathon submissions"
        icon={FolderOpen}
        actions={
          <Button onClick={() => navigate('/upload')}>
            Upload Project
          </Button>
        }
      />

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search projects..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Projects Table */}
      <DataTable
        columns={columns}
        data={filteredProjects}
        isLoading={isLoading}
        onRowClick={(item) => navigate(`/project/${item.id}`)}
        emptyMessage={searchQuery ? 'No projects match your search' : 'No projects uploaded yet'}
      />
    </div>
  );
}
