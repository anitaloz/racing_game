(ns racing-game.physics)

(defn degrees-to-radians [degrees]
  (* degrees (/ Math/PI 180)))

(defn update-player-position [player delta-time]
  (let [speed (:speed player 0)
        angle-rad (degrees-to-radians (:angle player 0))
        dx (* speed (Math/cos angle-rad) delta-time 60)
        dy (* speed (Math/sin angle-rad) delta-time 60)]
    (-> player
        (update :x + dx)
        (update :y + dy))))

(defn apply-friction [player delta-time]
  (if (zero? (:speed player))
    player
    (update player :speed #(max 0 (- % (* 0.02 delta-time 60))))))

(defn check-track-boundaries [player]
  (let [{:keys [x y]} player
        track-width 800
        track-height 600]
    (cond
      (< x 0) (assoc player :x 0 :speed 0)
      (> x track-width) (assoc player :x track-width :speed 0)
      (< y 0) (assoc player :y 0 :speed 0)
      (> y track-height) (assoc player :y track-height :speed 0)
      :else player)))

(defn update-player-physics [player current-time]
  (let [last-update (or (:last-update player) current-time)
        delta-time (/ (- current-time last-update) 1000.0)]
    (-> player
        (apply-friction delta-time)
        (update-player-position delta-time)
        (check-track-boundaries)
        (assoc :last-update current-time))))