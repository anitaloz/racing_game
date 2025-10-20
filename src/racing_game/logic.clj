(ns racing-game.logic
  (:require [clojure.core.async :as async]
            [racing-game.game-state :as game-state]
            [racing-game.server :as server]
            [racing-game.physics :as physics]))

(defn create-new-player [player-id name]
  {:id player-id
   :name name
   :x 400
   :y 300
   :speed 0
   :angle 0
   :max-speed 10
   :acceleration 0.2
   :deceleration 0.1
   :rotation-speed 3
   :color "#FF0000"
   :tires 100
   :last-update (System/currentTimeMillis)})

(defn process-command [game-state player-id command]
  (println "🎯 Processing command type:" (:type command) "for player:" player-id)

  (let [command-type (if (string? (:type command))
                       (keyword (:type command))
                       (:type command))]

    (case command-type
      :join
      (do
        (println "✅ JOIN COMMAND - Creating player:" player-id)
        (assoc-in game-state [:players player-id]
                  (create-new-player player-id (:name command "Player"))))

      :accelerate
      (do
        (println "🚀 ACCELERATE COMMAND for player:" player-id)
        (update-in game-state [:players player-id]
                   (fn [player]
                     (update player :speed (fn [speed]
                                             (min (:max-speed player)
                                                  (+ speed (:acceleration player 0.2))))))))

      :brake
      (do
        (println "🛑 BRAKE COMMAND for player:" player-id)
        (update-in game-state [:players player-id]
                   (fn [player]
                     (update player :speed (fn [speed]
                                             (max 0 (- speed (:deceleration player 0.1))))))))

      :steer-left
      (do
        (println "⬅️ STEER-LEFT COMMAND for player:" player-id)
        (update-in game-state [:players player-id]
                   (fn [player]
                     (update player :angle (fn [angle]
                                             (- angle (:rotation-speed player 3)))))))

      :steer-right
      (do
        (println "➡️ STEER-RIGHT COMMAND for player:" player-id)
        (update-in game-state [:players player-id]
                   (fn [player]
                     (update player :angle (fn [angle]
                                             (+ angle (:rotation-speed player 3)))))))

      :reset
      (do
        (println "🔄 RESET COMMAND for player:" player-id)
        (assoc-in game-state [:players player-id]
                  (create-new-player player-id (get-in game-state [:players player-id :name]))))

      (do
        (println "⚠️ Unknown command type:" command-type)
        game-state))))

(defn update-game-state [game-state]
  (let [current-time (System/currentTimeMillis)]
    (println "🔄 Applying physics to" (count (:players game-state)) "players")
    (update game-state :players
            (fn [players]
              (into {}
                    (map (fn [[id player]]
                           [id (physics/update-player-physics player current-time)]))
                    players)))))

(defn game-loop []
  (async/go-loop [frame 0]
    (let [start-time (System/currentTimeMillis)]

      ;; Обрабатываем команды из канала
      (loop []
        (when-let [cmd (async/poll! server/command-chan)]
          (println "📥 Processing command:" (:type (:command cmd)))
          (swap! game-state/game-state process-command
                 (:player-id cmd) (:command cmd))
          (recur)))

      ;; Обновляем физику и рассылаем состояние
      (let [current-state (swap! game-state/game-state update-game-state)
            players-count (count (:players current-state))]

        (when (pos? players-count)
          (let [player (first (vals (:players current-state)))]
            (println "📊 Player state - X:" (:x player) "Y:" (:y player) "Speed:" (:speed player) "Angle:" (:angle player))))

        (server/broadcast-to-all
          {:type :game-state
           :state {:players (:players current-state)}
           :timestamp (System/currentTimeMillis)}))

      ;; Задержка (60 FPS)
      (let [processing-time (- (System/currentTimeMillis) start-time)
            sleep-time (max 0 (- 16 processing-time))]
        (async/<! (async/timeout sleep-time)))

      (recur (inc frame)))))

(defn start-game-loop []
  (println "🎮 Starting game loop with physics...")
  (game-loop))