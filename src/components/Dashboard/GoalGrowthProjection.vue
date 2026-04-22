<template>
  <div class="goal-projection-container">
    <div class="header">
      <h3 class="title">Goal Growth Projection</h3>
      <span class="subtitle">Interactive projection showing the growth of each individual goal until completion</span>
      <div class="time-controls">
        <button :class="['time-button', { active: timeRange === 10 }]"@click="setTimeRange(10)">10 Years</button>
        <button :class="['time-button', { active: timeRange === 'max' }]"@click="setTimeRange('max')">Max</button>
      </div>
    </div>
    <div class="chart-area">
      <p v-if="!goals || goals.length === 0">No goals to display projections for.</p>
      <Line v-else :data="chartData" :options="chartOptions" :plugins="chartPlugins" :style="{height: '400px'}" :key="chartKey"/>
    </div>
  </div>
</template>

<script>
import { Line } from 'vue-chartjs';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler } from 'chart.js';
import Annotation from 'chartjs-plugin-annotation';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler, Annotation);

const GOAL_COLORS = ['#4A6CFD', '#34D399', '#F59E0B', '#EC4899', '#8B5CF6'];
const EXPECTED_RETURNS = {
  highYieldSavings: 0.03, sgGovSecurities: 0.03,
  indexFundsETFs: 0.085, reits: 0.058,
};
const GOAL_ICONS = {
  Retirement: '👵', Home: '🏡', Education: '🎓', 'Emergency Fund': '🚑',
  Travel: '✈️', Car: '🚗', Investment: '📈', Other: '🎯',
};

export default {
  name: 'GoalGrowthProjection',
  components: { Line },
  props: {
    goals: { type: Array, default: () => [] }
  },
  data() {
    return {
      timeRange: 10,
      chartKey: 0,
      chartData: {},
      chartOptions: {},
      chartPlugins: [Annotation], 
    };
  },
  watch: {
    goals: {
      handler() { this.buildChart(); },
      deep: true,
      immediate: true,
    },
    timeRange() {
      this.buildChart();
    }
  },
  methods: {
    buildChart() {
      if (!this.goals || this.goals.length === 0) return;

      const currentYear = new Date().getFullYear();
      let maxYear = 0;
      this.goals.forEach(goal => {
        const targetYear = goal.targetDate.toDate().getFullYear();
        if (targetYear > maxYear) maxYear = targetYear;
      });
      const projectionEndYear = this.timeRange === 'max' ? maxYear : currentYear + this.timeRange;
      const labels = Array.from({ length: projectionEndYear - currentYear + 1 }, (_, i) => currentYear + i);

      const projectionDatasets = this.goals.map((goal) => {
        let weightedReturn = 0;
        if (goal.allocation) {
          weightedReturn = (goal.allocation.highYieldSavings / 100 * EXPECTED_RETURNS.highYieldSavings) +
                           (goal.allocation.sgGovSecurities / 100 * EXPECTED_RETURNS.sgGovSecurities) +
                           (goal.allocation.indexFundsETFs / 100 * EXPECTED_RETURNS.indexFundsETFs) +
                           (goal.allocation.reits / 100 * EXPECTED_RETURNS.reits);
        }
        const data = [];
        let currentValue = goal.currentValue;
        for (const year of labels) {
          if (year > currentYear) {
            const shouldContribute = !(goal.status === 'completed');
            const annualContribution = shouldContribute ? (goal.monthlyContribution * 12) : 0;
            currentValue = (currentValue + annualContribution) * (1 + weightedReturn);
          }
          data.push(currentValue);
        }
        return { label: goal.title, data: data };
      });

      const annotations = {};
      projectionDatasets.forEach((dataset, datasetIndex) => {
        const goal = this.goals[datasetIndex];
        const completionIndex = dataset.data.findIndex(value => value >= goal.targetAmount);
        
        if (completionIndex > 0) {
          const completionYear = labels[completionIndex];
          let stackedYValue = 0;
          for (let i = 0; i <= datasetIndex; i++) {
            stackedYValue += projectionDatasets[i].data[completionIndex];
          }

          annotations[`line${datasetIndex}`] = {
            type: 'line',
            xMin: completionYear.toString(),
            xMax: completionYear.toString(),
            yMin: 0,
            yMax: stackedYValue,
            borderColor: 'rgba(52, 211, 153, 0.7)', borderWidth: 2, borderDash: [6, 6],
          };
          annotations[`label${datasetIndex}`] = {
            type: 'label',
            xValue: completionYear.toString(),
            yValue: stackedYValue,
            content: GOAL_ICONS[goal.category] || '🎯', font: { size: 16 },
            backgroundColor: 'rgba(30, 30, 30, 0.7)', borderRadius: 15, padding: 5, yAdjust: -15,
          };
        }
      });

      this.chartData = {
        labels: labels.map(y => y.toString()), 
        datasets: projectionDatasets.map((dataset, index) => ({
            ...dataset,
            backgroundColor: GOAL_COLORS[index % GOAL_COLORS.length] + '80',
            borderColor: GOAL_COLORS[index % GOAL_COLORS.length],
            fill: true,
            tension: 0.4,
        }))
      };

      this.chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { position: 'bottom' },
          tooltip: {
            backgroundColor: 'rgba(20, 20, 20, 0.9)',
            borderColor: 'rgba(100, 100, 100, 0.5)',
            borderWidth: 1, padding: 15,
            callbacks: {
              title: (tooltipItems) => `Year ${tooltipItems[0].label}`,
              label: (context) => {
                const individualValue = projectionDatasets[context.datasetIndex].data[context.dataIndex];
                return ` ${context.dataset.label}: $${Math.round(individualValue).toLocaleString()}`;
              },
              footer: (tooltipItems) => {
                const dataIndex = tooltipItems[0].dataIndex;
                const totalValue = projectionDatasets.reduce((sum, dataset) => sum + (dataset.data[dataIndex] || 0), 0);
                return `\nTotal Value: $${Math.round(totalValue).toLocaleString()}`;
              }
            }
          },
          annotation: { annotations }
        },
        scales: {
          y: { stacked: true, ticks: { callback: (value) => `$${Math.round(value / 1000)}k` } },
          x: { grid: { display: false } }
        }
      };

      this.chartKey++;
    },
    setTimeRange(years) {
      this.timeRange = years;
    }
  }
};
</script>

<style scoped>
.goal-projection-container {
  padding: 25px;
  background-color: #1E1E1E;
  border-radius: 8px;
  border: 1px solid #2a2a2a;
}
.header {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 25px;
  border-bottom: 1px solid #2a2a2a;
  padding-bottom: 15px;
}
.title {
  font-size: 1.4rem;
  font-weight: 600;
  color: #FFFFFF;
  margin: 0;
}
.subtitle {
  font-size: 0.85rem;
  color: #A0A0A0;
  margin-left: 15px;
  flex-grow: 1;
}
.time-controls {
  display: flex;
  gap: 10px;
}
.time-button {
  background-color: #2a2a2a;
  color: #A0A0A0;
  border: 1px solid #444;
  padding: 8px 15px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 0.85rem;
  transition: background-color 0.2s, color 0.2s;
}
.time-button:hover:not(.active) {
  background-color: #313131;
  color: #FFFFFF;
}
.time-button.active {
  background-color: #4A6CFD;
  color: #FFFFFF;
  border-color: #4A6CFD;
}
.chart-area {
  min-height: 400px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
}
</style>

