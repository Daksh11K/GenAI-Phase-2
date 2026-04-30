/**
 * Handles Wellness Tracker logic: habits, mood, and score calculation.
 */

const Tracker = {
    GOALS: {
        water: 8,
        sleep: 8,
        exercise: 30,
        meditate: 10
    },

    MOOD_SCORES: {
        happy: 10,
        okay: 5,
        stressed: -5,
        low: -10
    },

    init: () => {
        Tracker.updateUI();
        Tracker.calculateScore();
    },

    updateHabit: (habit, change) => {
        const habits = Storage.getHabits();
        
        let newVal = habits[habit] + change;
        if (newVal < 0) newVal = 0;
        
        // Prevent ridiculous numbers
        if (habit === 'water' && newVal > 30) newVal = 30;
        if (habit === 'sleep' && newVal > 24) newVal = 24;
        if (habit === 'exercise' && newVal > 300) newVal = 300;
        if (habit === 'meditate' && newVal > 120) newVal = 120;

        habits[habit] = newVal;
        Storage.saveHabits(habits);
        
        Tracker.updateUI();
        Tracker.calculateScore();
    },

    setMood: (mood) => {
        Storage.saveMood(mood);
        Tracker.calculateScore();
        return mood;
    },

    calculateScore: () => {
        const habits = Storage.getHabits();
        const todayMood = Storage.getTodayMood();

        let score = 0;

        // Calculate habit scores (proportional up to the goal, max 25 each)
        score += Math.min((habits.water / Tracker.GOALS.water) * 25, 25);
        score += Math.min((habits.sleep / Tracker.GOALS.sleep) * 25, 25);
        score += Math.min((habits.exercise / Tracker.GOALS.exercise) * 25, 25);
        score += Math.min((habits.meditate / Tracker.GOALS.meditate) * 25, 25);

        // Adjust for mood
        if (todayMood && Tracker.MOOD_SCORES[todayMood]) {
            score += Tracker.MOOD_SCORES[todayMood];
        }

        // Clamp score between 0 and 100
        score = Math.max(0, Math.min(Math.round(score), 100));

        Tracker.updateScoreUI(score);
    },

    updateUI: () => {
        const habits = Storage.getHabits();
        document.getElementById('val-water').textContent = habits.water;
        document.getElementById('val-sleep').textContent = habits.sleep;
        document.getElementById('val-exercise').textContent = habits.exercise;
        document.getElementById('val-meditate').textContent = habits.meditate;
    },

    updateScoreUI: (score) => {
        const scoreValEl = document.getElementById('wellness-score-value');
        const feedbackEl = document.getElementById('wellness-score-feedback');
        const circleEl = document.getElementById('wellness-score-circle');

        scoreValEl.textContent = score;

        let color = 'var(--accent-color)';
        let feedback = '';

        if (score >= 80) {
            color = '#10b981'; // Green
            feedback = 'Excellent! Keep up the great work.';
        } else if (score >= 50) {
            color = '#f59e0b'; // Yellow
            feedback = 'Good job! There is still room for improvement.';
        } else if (score > 0) {
            color = '#f43f5e'; // Red
            feedback = 'You can do better. Try drinking more water or sleeping earlier.';
        } else {
            feedback = 'Log your habits to see your wellness score!';
        }

        circleEl.style.background = `conic-gradient(${color} ${score}%, var(--bg-color) ${score}%)`;
        feedbackEl.textContent = feedback;
    }
};

window.Tracker = Tracker;
