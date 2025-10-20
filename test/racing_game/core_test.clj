(ns racing-game.core-test
      (:require [clojure.test :refer :all]
                [racing-game.logic :as logic]
                [racing-game.physics :as physics]))

  (deftest physics-test
           (testing "Player position update"
                    (let [player {:x 0 :y 0 :speed 1 :angle 0}
                          updated (physics/update-player-position player 1.0)]
                      (is (> (:x updated) 0)))))