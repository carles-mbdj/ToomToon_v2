import React, { useEffect, useState } from 'react';
import { BookOpen, Users, Eye, TrendingUp, Newspaper, Crown } from 'lucide-react';
import { webtoonsApi, usersApi, articlesApi } from '../api/services';
import toast from 'react-hot-toast';

interface Stats {
  totalWebtoons: number;
  totalUsers: number;
  premiumUsers: number;
  totalArticles: number;
  totalViews: number;
}

export const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<Stats>({
    totalWebtoons: 0,
    totalUsers: 0,
    premiumUsers: 0,
    totalArticles: 0,
    totalViews: 0,
  });
  const [loading, setLoading] = useState(true);
  const [recentWebtoons, setRecentWebtoons] = useState<any[]>([]);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const [webtoonsRes, usersRes, articlesRes] = await Promise.all([
        webtoonsApi.getAll(),
        usersApi.getAll(),
        articlesApi.getAll(),
      ]);

      const webtoons = webtoonsRes.data;
      const users = usersRes.data;
      const articles = articlesRes.data;

      setStats({
        totalWebtoons: webtoons.length,
        totalUsers: users.length,
        premiumUsers: users.filter((u: any) => u.subscription_type === 'premium').length,
        totalArticles: articles.length,
        totalViews: webtoons.reduce((sum: number, w: any) => sum + (w.views || 0), 0),
      });

      setRecentWebtoons(webtoons.slice(0, 5));
    } catch (error) {
      toast.error('Erreur lors du chargement des statistiques');
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    { label: 'Webtoons', value: stats.totalWebtoons, icon: BookOpen, color: 'bg-blue-500' },
    { label: 'Utilisateurs', value: stats.totalUsers, icon: Users, color: 'bg-green-500' },
    { label: 'Premium', value: stats.premiumUsers, icon: Crown, color: 'bg-yellow-500' },
    { label: 'Articles', value: stats.totalArticles, icon: Newspaper, color: 'bg-purple-500' },
    { label: 'Vues totales', value: stats.totalViews.toLocaleString(), icon: Eye, color: 'bg-pink-500' },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-12 h-12 border-4 border-[var(--primary)] border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text)]">Dashboard</h1>
        <p className="text-[var(--text-muted)] mt-1">Vue d'ensemble de ToomToon</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {statCards.map((stat) => (
          <div
            key={stat.label}
            className="bg-[var(--surface)] rounded-2xl p-6 flex items-center gap-4"
          >
            <div className={`w-12 h-12 ${stat.color} rounded-xl flex items-center justify-center`}>
              <stat.icon size={24} className="text-white" />
            </div>
            <div>
              <p className="text-2xl font-bold text-[var(--text)]">{stat.value}</p>
              <p className="text-sm text-[var(--text-muted)]">{stat.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Recent Webtoons */}
      <div className="bg-[var(--surface)] rounded-2xl p-6">
        <h2 className="text-lg font-semibold text-[var(--text)] mb-4">Webtoons récents</h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[var(--border)]">
                <th className="text-left py-3 px-4 text-sm font-medium text-[var(--text-muted)]">Titre</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-[var(--text-muted)]">Auteur</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-[var(--text-muted)]">Genre</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-[var(--text-muted)]">Vues</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-[var(--text-muted)]">Épisodes</th>
              </tr>
            </thead>
            <tbody>
              {recentWebtoons.map((webtoon) => (
                <tr key={webtoon.id} className="border-b border-[var(--border)] hover:bg-[var(--surface-light)]">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      {webtoon.cover_image ? (
                        <img src={webtoon.cover_image} alt="" className="w-10 h-14 object-cover rounded-lg" />
                      ) : (
                        <div className="w-10 h-14 bg-[var(--surface-light)] rounded-lg flex items-center justify-center">
                          <BookOpen size={16} className="text-[var(--text-muted)]" />
                        </div>
                      )}
                      <span className="font-medium text-[var(--text)]">{webtoon.title}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-[var(--text-secondary)]">{webtoon.author}</td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-1 bg-[var(--primary)]/20 text-[var(--primary)] text-xs font-medium rounded-full">
                      {webtoon.genre}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right text-[var(--text-secondary)]">
                    {(webtoon.views || 0).toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right text-[var(--text-secondary)]">
                    {webtoon.total_episodes || 0}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
